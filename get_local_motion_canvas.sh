#!/bin/bash
# Set up Motion Canvas by cloning the repo locally.
# This is needed because audio support is not yet in the npm package.

set -ex # exit on error, print commands

# Clone motion-canvas repository
if [ ! -d "motion-canvas" ]; then
	git clone https://github.com/motion-canvas/motion-canvas.git
fi

cd motion-canvas
git pull

# Install dependencies
npm install

# Fix TypeScript configuration for core package
# Set sed in-place flag based on OS
SED_INPLACE=(-i)
[[ "$OSTYPE" == "darwin"* ]] && SED_INPLACE=(-i '')
sed "${SED_INPLACE[@]}" 's/"target": "es2020",/"target": "es2020",\n    "lib": ["es2020", "dom", "es2022.intl"],/' packages/core/tsconfig.json

# Build all packages
npx lerna run build

# Install and link the internal package
cd packages/internal
npm install
npm link

# Go back to main project and link the internal package
cd ../../..
npm link @motion-canvas/internal

# Install project dependencies
npm install

echo "Motion Canvas setup complete!"
