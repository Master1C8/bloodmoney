package main

import (
	"os"
	"path/filepath"
	"syscall"
)

func lockFile(root *os.Root) (func(), error) {
	path, err := syscall.UTF16PtrFromString(filepath.Join(root.Name(), stateDir, "lock"))
	if err != nil {
		return nil, err
	}
	handle, err := syscall.CreateFile(path, syscall.GENERIC_READ|syscall.GENERIC_WRITE,
		0, nil, syscall.OPEN_ALWAYS, syscall.FILE_FLAG_OPEN_REPARSE_POINT, 0)
	if err != nil {
		return nil, err
	}
	return func() { syscall.CloseHandle(handle) }, nil
}
