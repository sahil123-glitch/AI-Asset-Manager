let _pythonReady = false;

export function setPythonReady(ready: boolean) {
  _pythonReady = ready;
}

export function isPythonReady() {
  return _pythonReady;
}
