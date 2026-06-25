#!/bin/zsh
set -euo pipefail

echo "Downloading the iOS Simulator runtime for Xcode..."
echo "This can be a large download and may take a while."
echo

xcodebuild -downloadPlatform iOS

echo
echo "iOS Simulator runtime download finished."
echo "You can verify with: xcrun simctl list runtimes"
read -r "?Press Return to close..."
