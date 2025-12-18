const sharp = require('sharp');
const path = require('path');

const SPLASH_WIDTH = 1284;
const SPLASH_HEIGHT = 2778;
const BACKGROUND_COLOR = '#0A0E1A';

// Different source files for different assets
const ICON_SOURCE = 'icon.png';    // App icon, favicon, adaptive icon
const SPLASH_SOURCE = 'logo.jpg';  // Splash screen

async function generateSplash() {
  const logoPath = path.join(__dirname, '..', SPLASH_SOURCE);
  const outputPath = path.join(__dirname, '..', 'assets', 'images', 'splash.png');

  // Get logo dimensions
  const logoMeta = await sharp(logoPath).metadata();

  // Scale logo to fit nicely in center (about 60% of width)
  const targetWidth = Math.floor(SPLASH_WIDTH * 0.6);
  const scale = targetWidth / logoMeta.width;
  const targetHeight = Math.floor(logoMeta.height * scale);

  // Resize logo
  const resizedLogo = await sharp(logoPath)
    .resize(targetWidth, targetHeight)
    .toBuffer();

  // Create splash with logo centered
  await sharp({
    create: {
      width: SPLASH_WIDTH,
      height: SPLASH_HEIGHT,
      channels: 3,
      background: BACKGROUND_COLOR
    }
  })
  .composite([{
    input: resizedLogo,
    gravity: 'center'
  }])
  .png()
  .toFile(outputPath);

  console.log('✓ Generated splash.png (from logo.jpg)');
}

async function generateIcon() {
  const iconPath = path.join(__dirname, '..', ICON_SOURCE);
  const outputPath = path.join(__dirname, '..', 'assets', 'images', 'icon.png');

  await sharp(iconPath)
    .resize(1024, 1024, { fit: 'cover' })
    .png()
    .toFile(outputPath);

  console.log('✓ Generated icon.png (1024x1024 from icon.png)');
}

async function generateAdaptiveIcon() {
  const iconPath = path.join(__dirname, '..', ICON_SOURCE);
  const outputPath = path.join(__dirname, '..', 'assets', 'images', 'adaptive-icon.png');

  // For adaptive icon, we need padding around the logo
  // Android adaptive icons use a 108dp canvas with 72dp safe zone
  const canvasSize = 1024;
  const safeZoneRatio = 72 / 108;
  const logoSize = Math.floor(canvasSize * safeZoneRatio);

  const resizedLogo = await sharp(iconPath)
    .resize(logoSize, logoSize, { fit: 'cover' })
    .toBuffer();

  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: BACKGROUND_COLOR
    }
  })
  .composite([{
    input: resizedLogo,
    gravity: 'center'
  }])
  .png()
  .toFile(outputPath);

  console.log('✓ Generated adaptive-icon.png (1024x1024 from icon.png)');
}

async function generateFavicon() {
  const iconPath = path.join(__dirname, '..', ICON_SOURCE);
  const outputPath = path.join(__dirname, '..', 'assets', 'images', 'favicon.png');

  await sharp(iconPath)
    .resize(48, 48, { fit: 'cover' })
    .png()
    .toFile(outputPath);

  console.log('✓ Generated favicon.png (48x48 from icon.png)');
}

async function main() {
  try {
    await generateIcon();
    await generateAdaptiveIcon();
    await generateSplash();
    await generateFavicon();
    console.log('\nAll assets generated successfully!');
  } catch (error) {
    console.error('Error generating assets:', error);
    process.exit(1);
  }
}

main();
