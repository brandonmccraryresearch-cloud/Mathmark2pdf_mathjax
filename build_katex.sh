
#!/bin/bash
set -e

# ==========================================
# MathMark2PDF KaTeX Build & Install Script
# ==========================================

# Configuration
KATEX_REPO="https://github.com/KaTeX/KaTeX.git"
BUILD_DIR="temp_katex_build"
TARGET_DIR="./public/katex"
INDEX_FILE="index.html"

# 1. Prerequisite Checks
echo "🔍 Checking build environment..."
if ! command -v git &> /dev/null; then echo "❌ Error: git is required."; exit 1; fi
if ! command -v node &> /dev/null; then echo "❌ Error: node is required."; exit 1; fi
if ! command -v yarn &> /dev/null; then echo "❌ Error: yarn is required (npm install -g yarn)."; exit 1; fi

# 2. Clone KaTeX
echo "📦 Cloning KaTeX repository..."
rm -rf $BUILD_DIR
git clone $KATEX_REPO $BUILD_DIR

# 3. Build from Source
echo "🛠️  Building KaTeX (this may take a moment)..."
cd $BUILD_DIR
yarn install

# Force inclusion of all font formats to support all project environments
export USE_WOFF2=true
export USE_WOFF=true
export USE_TTF=true

yarn build
cd ..

# 4. Install to Project
echo "📂 Installing artifacts to $TARGET_DIR..."
mkdir -p $TARGET_DIR
# Copy the dist contents (css, fonts, js)
cp -r $BUILD_DIR/dist/* $TARGET_DIR/

# 5. Update index.html
echo "📝 Updating $INDEX_FILE to use local KaTeX..."

# Replace the CDN link with the local link using sed
# We look for the jsdelivr katex css link and replace it
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS sed requires empty string for -i
  sed -i '' 's|https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css|/katex/katex.min.css|g' $INDEX_FILE
else
  # Linux sed
  sed -i 's|https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css|/katex/katex.min.css|g' $INDEX_FILE
fi

# 6. Cleanup
echo "🧹 Cleaning up build files..."
rm -rf $BUILD_DIR

echo "✅ Success! KaTeX has been built and installed."
echo "   - Assets location: $TARGET_DIR"
echo "   - index.html updated to use local CSS."
