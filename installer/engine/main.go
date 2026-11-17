package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

//go:embed payload.zip
var payload []byte

const stateDir = ".vnrevival-bloodmoney"
const receipt = stateDir + "/state.json"
const boothPlugin = "www/js/plugins/MessageWindow.js"

// Hashes of replaced files from the published installer-v1.0.0 payload.
var previousLocaleFiles = map[string]map[string]string{
	"el": {
		"www/data/Map001.json": "6430bcfc89113cb51cbcb1043a714cebcfa81933e54e519ca5eae0d220c6e2a2",
	},
}

type catalog struct {
	Identity map[string]string
	Original map[string]string
	Locales  map[string]map[string]string
	archive  *zip.Reader
	paths    []string
}

type state struct {
	Active  string
	Pending string
}

func loadCatalog() (*catalog, error) {
	var c catalog
	archive, err := zip.NewReader(bytes.NewReader(payload), int64(len(payload)))
	if err != nil {
		return nil, err
	}
	data, err := fs.ReadFile(archive, "manifest.json")
	if err != nil {
		return nil, err
	}
	if err = json.Unmarshal(data, &c); err != nil {
		return nil, err
	}
	c.archive = archive
	for path := range c.Original {
		c.paths = append(c.paths, path)
	}
	slices.Sort(c.paths)
	return &c, nil
}

func (c *catalog) version(locale, path string) string {
	if value, exists := c.Locales[locale][path]; exists {
		return value
	}
	return c.Original[path]
}

func digest(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// Resolve each component before opening a managed file. Root also confines
// operations if a component changes between the check and the operation.
func safePath(root *os.Root, path string) (bool, error) {
	parts := strings.Split(path, "/")
	for index := range parts {
		name := strings.Join(parts[:index+1], "/")
		info, err := root.Lstat(name)
		if errors.Is(err, fs.ErrNotExist) {
			return false, nil
		}
		if err != nil {
			return false, err
		}
		if (index == len(parts)-1 && !info.Mode().IsRegular()) ||
			(index != len(parts)-1 && !info.IsDir()) {
			return false, fmt.Errorf("unexpected file or link at %s", name)
		}
	}
	return true, nil
}

func fileDigest(root *os.Root, path string) (string, error) {
	exists, err := safePath(root, path)
	if !exists || err != nil {
		return "", err
	}
	file, err := root.Open(path)
	if err != nil {
		return "", err
	}
	defer file.Close()
	hash := sha256.New()
	if _, err = io.Copy(hash, file); err != nil {
		return "", err
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

func (c *catalog) openGame(path string) (*os.Root, error) {
	path, err := filepath.Abs(path)
	if err != nil {
		return nil, err
	}
	for _, candidate := range []string{path, filepath.Join(path, "Click Me")} {
		root, err := os.OpenRoot(candidate)
		if err != nil {
			continue
		}
		supported := true
		for file, expected := range c.Identity {
			actual, err := fileDigest(root, file)
			if err != nil || actual != expected {
				supported = false
				break
			}
		}
		if supported {
			return root, nil
		}
		root.Close()
	}
	return nil, errors.New("Choose the extracted BLOODMONEY! Windows 1.0 folder from itch.io (usually Click Me).")
}

func (c *catalog) readState(root *os.Root) (state, error) {
	current := state{Active: "en"}
	exists, err := safePath(root, receipt)
	if err != nil || !exists {
		return current, err
	}
	data, err := root.ReadFile(receipt)
	if err != nil {
		return current, err
	}
	if err = json.Unmarshal(data, &current); err != nil {
		return current, err
	}
	if c.Locales[current.Active] == nil || (current.Pending != "" && c.Locales[current.Pending] == nil) {
		return current, errors.New("Unrecognized installer state. Use the installer version that created it.")
	}
	return current, nil
}

func atomicWrite(root *os.Root, path string, data []byte) error {
	name := stateDir + "/stage-" + rand.Text()
	file, err := root.OpenFile(name, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0644)
	if err != nil {
		return err
	}
	defer root.Remove(name)
	if _, err = file.Write(data); err == nil {
		err = file.Sync()
	}
	closeErr := file.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return root.Rename(name, path)
}

func writeState(root *os.Root, current state) error {
	data, err := json.Marshal(current)
	if err != nil {
		return err
	}
	return atomicWrite(root, receipt, data)
}

func backupPath(hash string) string { return stateDir + "/original-" + hash }

func (c *catalog) content(root *os.Root, locale, path, expected string) ([]byte, error) {
	var data []byte
	var err error
	if c.Locales[locale][path] == expected {
		data, err = fs.ReadFile(c.archive, expected)
	} else {
		var exists bool
		exists, err = safePath(root, backupPath(expected))
		if err == nil && !exists && path == boothPlugin && expected == c.Original[path] {
			// The earlier localizations did not manage this file or save its backup.
			data, err = fs.ReadFile(c.archive, expected)
			exists = err == nil
		}
		if err == nil && !exists {
			err = errors.New("original backup is missing")
		}
		if err == nil && data == nil {
			data, err = root.ReadFile(backupPath(expected))
		}
	}
	if err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	if digest(data) != expected {
		return nil, fmt.Errorf("%s: content verification failed", path)
	}
	return data, nil
}

func (c *catalog) previousVersion(locale, path string) string {
	if locale != "" && locale != "en" && path == boothPlugin {
		return c.Original[path]
	}
	return previousLocaleFiles[locale][path]
}

func (c *catalog) matches(locale, path, actual string) bool {
	return actual == c.version(locale, path) || (actual != "" && actual == c.previousVersion(locale, path))
}

func (c *catalog) preflight(root *os.Root, from, to string, recovering bool) (bool, error) {
	isCurrent := true
	for _, path := range c.paths {
		actual, err := fileDigest(root, path)
		if err != nil {
			return false, err
		}
		if !c.matches(from, path, actual) && (!recovering || !c.matches(to, path, actual)) {
			return false, fmt.Errorf("Unexpected game file: %s. Use an original copy or the copy previously managed by this installer.", path)
		}
		isCurrent = isCurrent && actual == c.version(from, path)
	}
	return isCurrent, nil
}

func (c *catalog) prepare(root *os.Root, from, to string) error {
	for _, path := range c.paths {
		old, next := c.version(from, path), c.version(to, path)
		if old == next && c.previousVersion(from, path) == "" {
			continue
		}
		if old != "" && old == c.Original[path] {
			backup := backupPath(old)
			actual, err := fileDigest(root, backup)
			if err != nil {
				return err
			}
			if actual == "" {
				data, err := root.ReadFile(path)
				if err != nil {
					return err
				}
				if digest(data) != old {
					return fmt.Errorf("%s changed during installation", path)
				}
				if err = atomicWrite(root, backup, data); err != nil {
					return err
				}
			} else if actual != old {
				return fmt.Errorf("Original backup for %s is damaged.", path)
			}
		}
		for _, locale := range []string{from, to} {
			if version := c.version(locale, path); version != "" {
				if _, err := c.content(root, locale, path, version); err != nil {
					return err
				}
			}
		}
	}
	return nil
}

func (c *catalog) apply(root *os.Root, from, to string, recovering bool) error {
	for _, path := range c.paths {
		before, after := c.version(from, path), c.version(to, path)
		if before == after && c.previousVersion(from, path) == "" && c.previousVersion(to, path) == "" {
			continue
		}
		actual, err := fileDigest(root, path)
		if err != nil {
			return err
		}
		if actual == after {
			continue
		}
		if !c.matches(from, path, actual) && (!recovering || !c.matches(to, path, actual)) {
			return fmt.Errorf("%s changed during installation", path)
		}
		if after == "" {
			err = root.Remove(path)
		} else {
			var data []byte
			data, err = c.content(root, to, path, after)
			if err == nil {
				err = root.MkdirAll(filepath.Dir(path), 0755)
			}
			if err == nil {
				err = atomicWrite(root, path, data)
			}
		}
		if err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
	}
	isCurrent, err := c.preflight(root, to, "", false)
	if err == nil && !isCurrent {
		return errors.New("Installed files do not match the selected language version.")
	}
	return err
}

func (c *catalog) recover(root *os.Root, current state) error {
	if _, err := c.preflight(root, current.Pending, current.Active, true); err != nil {
		return err
	}
	if err := c.apply(root, current.Pending, current.Active, true); err != nil {
		return err
	}
	return writeState(root, state{Active: current.Active})
}

func (c *catalog) recognizeExisting(root *os.Root) (string, error) {
	actual := make(map[string]string, len(c.paths))
	for _, path := range c.paths {
		hash, err := fileDigest(root, path)
		if err != nil {
			return "", err
		}
		actual[path] = hash
	}
	match := ""
	for locale := range c.Locales {
		matches := true
		for _, path := range c.paths {
			if !c.matches(locale, path, actual[path]) {
				matches = false
				break
			}
		}
		if matches {
			if locale == "en" {
				return locale, nil
			}
			if match != "" {
				return "", errors.New("The installed language could not be identified uniquely.")
			}
			match = locale
		}
	}
	if match == "" {
		return "", errors.New("Unexpected game files. Choose a clean copy or a verified BLOODMONEY! localization.")
	}
	return match, nil
}

func (c *catalog) adoptExisting(root *os.Root, locale string) error {
	for _, path := range c.paths {
		original := c.Original[path]
		if original == "" || original == c.version(locale, path) {
			continue
		}
		data, err := fs.ReadFile(c.archive, original)
		if err != nil || digest(data) != original {
			return fmt.Errorf("Original file could not be verified: %s", path)
		}
		backup := backupPath(original)
		hash, err := fileDigest(root, backup)
		if err != nil {
			return err
		}
		if hash == original {
			continue
		}
		if hash != "" {
			return fmt.Errorf("Original backup for %s is damaged.", path)
		}
		if err := atomicWrite(root, backup, data); err != nil {
			return err
		}
	}
	if _, err := c.preflight(root, locale, "", false); err != nil {
		return err
	}
	return writeState(root, state{Active: locale})
}

func (c *catalog) install(root *os.Root, locale string) error {
	if c.Locales[locale] == nil {
		return errors.New("Unknown language.")
	}
	if err := root.Mkdir(stateDir, 0700); err != nil && !errors.Is(err, fs.ErrExist) {
		return err
	}
	if info, err := root.Lstat(stateDir); err != nil || !info.IsDir() {
		return errors.New("Unexpected installer state folder.")
	}
	if _, err := safePath(root, stateDir+"/lock"); err != nil {
		return err
	}
	unlock, err := lockFile(root)
	if err != nil {
		return fmt.Errorf("Cannot lock this installation: %w", err)
	}
	defer unlock()
	hasReceipt, err := safePath(root, receipt)
	if err != nil {
		return err
	}
	current, err := c.readState(root)
	if err != nil {
		return err
	}
	if !hasReceipt {
		active, err := c.recognizeExisting(root)
		if err != nil {
			return err
		}
		if active != "en" {
			if err := c.adoptExisting(root, active); err != nil {
				return err
			}
			current.Active = active
		}
	}
	if current.Pending != "" {
		if err = c.recover(root, current); err != nil {
			return fmt.Errorf("Interrupted install could not be recovered: %w", err)
		}
	}
	isCurrent, err := c.preflight(root, current.Active, "", false)
	if err != nil || (current.Active == locale && isCurrent) {
		return err
	}
	if err = c.prepare(root, current.Active, locale); err != nil {
		return err
	}
	current.Pending = locale
	if err = writeState(root, current); err != nil {
		return err
	}
	if err = c.apply(root, current.Active, locale, false); err == nil {
		err = writeState(root, state{Active: locale})
	}
	if err != nil {
		if rollback := c.recover(root, current); rollback != nil {
			return fmt.Errorf("Install failed: %w. Recovery needs attention: %v", err, rollback)
		}
		return fmt.Errorf("Install failed and was rolled back: %w", err)
	}
	return nil
}

func run(args []string) (string, error) {
	if len(args) != 2 && len(args) != 3 {
		return "", errors.New("Usage: engine inspect GAME_FOLDER | engine install GAME_FOLDER LANGUAGE")
	}
	c, err := loadCatalog()
	if err != nil {
		return "", err
	}
	root, err := c.openGame(args[1])
	if err != nil {
		return "", err
	}
	defer root.Close()
	switch {
	case args[0] == "inspect" && len(args) == 2:
		current, err := c.readState(root)
		return current.Active + "\n" + root.Name(), err
	case args[0] == "install" && len(args) == 3:
		err := c.install(root, args[2])
		return root.Name(), err
	default:
		return "", errors.New("Unknown installer command.")
	}
}

func main() {
	args := os.Args[1:]
	var status string
	if len(args) == 5 && args[3] == "--status" {
		status, args = args[4], args[:3]
	}
	output, err := run(args)
	prefix := "SUCCESS\n"
	if err != nil {
		prefix, output = "ERROR\n", err.Error()
	}
	if status != "" {
		if writeErr := os.WriteFile(status, []byte(prefix+output), 0600); writeErr != nil {
			err = writeErr
		}
	} else {
		fmt.Println(prefix + output)
	}
	if err != nil {
		os.Exit(1)
	}
}
