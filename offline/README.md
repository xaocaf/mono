# mono offline

the same editor in its own window. it makes no network requests.

## run

needs python 3.10 or newer.

```bash
python3 -m venv env
env/bin/pip install -r requirements.txt
env/bin/python main.py
```

on windows use `env\Scripts\pip` and `env\Scripts\python`.

if mono says it can't use your computer's graphics, start it like this on linux:

```bash
QTWEBENGINE_CHROMIUM_FLAGS="--ignore-gpu-blocklist --disable-gpu-compositing" env/bin/python main.py
```

## how it works

`main.py` serves the editor to its own window and writes the photo where you choose. saving needs a token that changes every launch, and only requests from this computer are answered.

`gui/` is made from [`online/`](../online). change it there, then run `npm run offline` in that folder.
