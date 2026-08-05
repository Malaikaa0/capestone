#!/bin/bash

# Test script to check if GET /api/widgets works

echo "Testing GET /api/widgets endpoint..."
echo

# You need to get a real JWT token from your browser
# Open browser DevTools → Application → Local Storage → supabase.auth.token
# Copy the access_token value

echo "Getting token from Supabase..."
echo "Go to your browser:"
echo "1. Open DevTools (F12)"
echo "2. Go to Application tab"
echo "3. Local Storage → http://localhost:5173"
echo "4. Find the key starting with 'sb-' and ending with '-auth-token'"
echo "5. Copy the 'access_token' value"
echo
echo "Then run:"
echo 'TOKEN="your-token-here"'
echo 'curl -H "Authorization: Bearer \$TOKEN" http://localhost:3001/api/widgets'
