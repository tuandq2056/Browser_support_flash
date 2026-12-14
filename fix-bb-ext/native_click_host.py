#!/usr/bin/env python3
"""
Chrome Native Messaging host for trusted OS-level mouse clicks via /dev/uinput.
Works natively on GNOME Wayland + XWayland + Chromium PepperFlash.
"""

import fcntl
import json
import os
import struct
import sys
import time

EV_SYN = 0x00
EV_KEY = 0x01
EV_ABS = 0x03

SYN_REPORT = 0x00
BTN_LEFT = 0x110
ABS_X = 0x00
ABS_Y = 0x01

UI_SET_EVBIT = 0x40045564
UI_SET_KEYBIT = 0x40045565
UI_SET_ABSBIT = 0x40045567
UI_DEV_SETUP = 0x405C5503
UI_ABS_SETUP = 0x401C5504
UI_DEV_CREATE = 0x5501
UI_DEV_DESTROY = 0x5502


class UInputAbsMouse:
    def __init__(self, screen_w=1920, screen_h=1080):
        self.screen_w = int(screen_w)
        self.screen_h = int(screen_h)
        self.fd = os.open("/dev/uinput", os.O_WRONLY | os.O_NONBLOCK)
        try:
            fcntl.ioctl(self.fd, UI_SET_EVBIT, EV_KEY)
            fcntl.ioctl(self.fd, UI_SET_KEYBIT, BTN_LEFT)
            fcntl.ioctl(self.fd, UI_SET_EVBIT, EV_ABS)
            fcntl.ioctl(self.fd, UI_SET_ABSBIT, ABS_X)
            fcntl.ioctl(self.fd, UI_SET_ABSBIT, ABS_Y)

            abs_x = struct.pack("<HHiiiiii", ABS_X, 0, 0, 0, max(1, self.screen_w - 1), 0, 0, 0)
            abs_y = struct.pack("<HHiiiiii", ABS_Y, 0, 0, 0, max(1, self.screen_h - 1), 0, 0, 0)
            fcntl.ioctl(self.fd, UI_ABS_SETUP, abs_x)
            fcntl.ioctl(self.fd, UI_ABS_SETUP, abs_y)

            setup = struct.pack("<HHHH80sI", 0x03, 0x1234, 0x5678, 1, b"flash-browser-mouse", 0)
            fcntl.ioctl(self.fd, UI_DEV_SETUP, setup)
            fcntl.ioctl(self.fd, UI_DEV_CREATE)
            time.sleep(0.2)
        except Exception:
            os.close(self.fd)
            raise

    def _emit(self, ev_type, code, value):
        os.write(self.fd, struct.pack("<QQHHi", 0, 0, ev_type, code, value))

    def move(self, x, y):
        x = max(0, min(self.screen_w - 1, int(round(x))))
        y = max(0, min(self.screen_h - 1, int(round(y))))
        self._emit(EV_ABS, ABS_X, x)
        self._emit(EV_ABS, ABS_Y, y)
        self._emit(EV_SYN, SYN_REPORT, 0)

    def click(self, x, y, hold_sec=0.045):
        self.move(x, y)
        time.sleep(0.025)
        self._emit(EV_KEY, BTN_LEFT, 1)
        self._emit(EV_SYN, SYN_REPORT, 0)
        time.sleep(hold_sec)
        self._emit(EV_KEY, BTN_LEFT, 0)
        self._emit(EV_SYN, SYN_REPORT, 0)

    def close(self):
        try:
            self._emit(EV_KEY, BTN_LEFT, 0)
            self._emit(EV_SYN, SYN_REPORT, 0)
        except OSError:
            pass
        try:
            fcntl.ioctl(self.fd, UI_DEV_DESTROY)
        except OSError:
            pass
        os.close(self.fd)


def read_msg():
    raw_len = sys.stdin.buffer.read(4)
    if not raw_len or len(raw_len) < 4:
        return None
    msg_len = struct.unpack("<I", raw_len)[0]
    data = sys.stdin.buffer.read(msg_len)
    if not data or len(data) < msg_len:
        return None
    return json.loads(data.decode("utf-8"))


def send_msg(obj):
    encoded = json.dumps(obj).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("<I", len(encoded)))
    sys.stdout.buffer.write(encoded)
    sys.stdout.buffer.flush()


def main():
    mouse = None
    try:
        while True:
            msg = read_msg()
            if msg is None:
                break
            cmd = msg.get("cmd")
            sw = int(msg.get("screenW") or 1920)
            sh = int(msg.get("screenH") or 1080)
            if mouse is None or mouse.screen_w != sw or mouse.screen_h != sh:
                if mouse is not None:
                    mouse.close()
                mouse = UInputAbsMouse(sw, sh)

            if cmd == "move":
                mouse.move(msg["x"], msg["y"])
                send_msg({"ok": True})
            elif cmd == "click":
                mouse.click(msg["x"], msg["y"])
                send_msg({"ok": True})
            elif cmd == "ping":
                send_msg({"ok": True})
            else:
                send_msg({"ok": False, "error": f"Unknown cmd: {cmd}"})
    except Exception as exc:
        try:
            send_msg({"ok": False, "error": str(exc)})
        except Exception:
            pass
    finally:
        if mouse is not None:
            mouse.close()


if __name__ == "__main__":
    main()
