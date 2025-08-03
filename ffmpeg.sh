#!/bin/bash

echo "$@" >/dev/tty
exec /usr/bin/ffmpeg "$@"
