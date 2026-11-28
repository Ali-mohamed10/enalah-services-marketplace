#!/bin/bash

echo "🚀 Deploying Backend to Vercel..."
echo ""

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null
then
    echo "❌ Vercel CLI is not installed."
    echo "📦 Installing Vercel CLI..."
    npm install -g vercel
fi

echo "✅ Vercel CLI is ready"
echo ""

# Deploy to production
echo "📤 Deploying to production..."
vercel --prod

echo ""
echo "✅ Deployment complete!"
echo ""
echo "🔍 Next steps:"
echo "1. Check the deployment URL in the output above"
echo "2. Update BACKEND_URL in your frontend .env if needed"
echo "3. Test the API from your frontend"
echo ""
