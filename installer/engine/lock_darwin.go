package main

import (
	"os"
	"syscall"
)

func lockFile(root *os.Root) (func(), error) {
	file, err := root.OpenFile(stateDir+"/lock", os.O_CREATE|os.O_RDWR, 0600)
	if err != nil {
		return nil, err
	}
	if err = syscall.Flock(int(file.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		file.Close()
		return nil, err
	}
	return func() { file.Close() }, nil
}
