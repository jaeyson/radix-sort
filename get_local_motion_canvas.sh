#!/bin/bash

# Clone motion-canvas repository
if [ ! -d "motion-canvas" ]; then
    git clone https://github.com/motion-canvas/motion-canvas.git
fi

cd motion-canvas

# Install dependencies
npm install

# Fix TypeScript configuration for core package
sed -i '' 's/"target": "es2020",/"target": "es2020",\n    "lib": ["es2020", "dom", "es2022.intl"],/' packages/core/tsconfig.json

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