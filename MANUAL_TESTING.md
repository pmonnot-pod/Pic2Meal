# Manual Testing Guide for Image Analysis

Since the terminal is having issues, here's how to test the image analysis functionality manually:

## 🚀 Step-by-Step Testing

### 1. Set Up Environment Variables

**Option A: Create .env file manually**
1. In your project root, create a file named `.env`
2. Add this content:
```
OPENAI_API_KEY=your-key-here
API_PORT=4000
```

**Option B: Set in your system**
- macOS/Linux: `export OPENAI_API_KEY="your-key-here"`
- Windows: `set OPENAI_API_KEY=your-key-here`

### 2. Install Dependencies

Since terminal isn't working, you can:
1. Use VS Code's integrated terminal (View → Terminal)
2. Use your system's terminal/command prompt
3. Run these commands from the project root:

```bash
# Install dependencies
pnpm install

# Build packages
pnpm build
```

### 3. Start the API Server

```bash
cd apps/api
pnpm dev
```

The server should start on http://localhost:4000

### 4. Test the API

**Using Postman or similar tool:**
1. Create a new POST request to `http://localhost:4000/v1/capture/detect`
2. Set body to `form-data`
3. Add fields:
   - `image`: Select your image file
   - `category`: Type "fridge", "pantry", or "freezer"

**Using curl (if you have it):**
```bash
curl -X POST http://localhost:4000/v1/capture/detect \
  -F "image=@your-image.jpg" \
  -F "category=fridge"
```

**Using the test script (if terminal works):**
```bash
# Make executable first
chmod +x test-curl.sh

# Test with an image
./test-curl.sh your-fridge-photo.jpg fridge
```

## 📸 What to Test

### Test Images
1. **Fridge**: Take a photo of your refrigerator contents
2. **Pantry**: Photo of dry goods, canned foods, spices
3. **Freezer**: Photo of frozen items

### Expected Results
- API should return detected ingredients with confidence scores
- Each ingredient should have an `ingredient_id` like "ING:chicken_breast"
- Confidence scores should be between 0.0 and 1.0
- Source category should match what you sent

## 🔍 Troubleshooting

### Common Issues

1. **"OpenAI API key not configured"**
   - Check your `.env` file exists
   - Verify the API key is correct
   - Restart the server after setting environment variables

2. **"No image file provided"**
   - Make sure you're sending the image as `form-data`
   - Check the field name is exactly "image"

3. **"Invalid category"**
   - Use only: "fridge", "pantry", or "freezer"
   - Check spelling and case

4. **Build errors**
   - Run `pnpm build` from project root
   - Check that all packages built successfully

### Debug Steps

1. **Check server logs** - Look for error messages in the API server console
2. **Verify environment** - Make sure OPENAI_API_KEY is set
3. **Test API key** - Use the test script: `node test-image-analysis.js`
4. **Check file format** - Ensure image is JPEG, PNG, or WebP

## ✅ Success Indicators

- API returns 200 status
- Response contains `detected` array with ingredients
- Each ingredient has proper structure
- Confidence scores are reasonable (0.6+)
- No error messages in server console

## 🎯 Next Steps

Once basic testing works:
1. Test with different image types
2. Try different categories
3. Test error handling (invalid files, missing fields)
4. Integrate with the web frontend
5. Test meal planning with detected ingredients

## 📞 Getting Help

If you're still having issues:
1. Check the server console for error messages
2. Verify your OpenAI API key works
3. Try with a simple test image first
4. Check the `IMAGE_ANALYSIS_README.md` for more details
