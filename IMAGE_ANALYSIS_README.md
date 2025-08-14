# Image Analysis with OpenAI Vision

This project now includes AI-powered image analysis to detect ingredients from photos of your fridge, pantry, and freezer using OpenAI's GPT-4 Vision model.

## 🚀 Quick Start

### 1. Test the OpenAI API
```bash
# Test if your API key works
pnpm test:vision
```

### 2. Start the API server
```bash
# Set your OpenAI API key (replace with your actual key; do not commit real secrets)
export OPENAI_API_KEY="your-key-here"

# Start the API server
cd apps/api
pnpm dev
```

### 3. Test with an image
Use the `/v1/capture/detect` endpoint to analyze images:

```bash
curl -X POST http://localhost:4000/v1/capture/detect \
  -F "image=@your-fridge-photo.jpg" \
  -F "category=fridge"
```

## 📸 How It Works

### Supported Categories
- **fridge** - Fresh produce, dairy, meat, leftovers
- **pantry** - Dry goods, canned foods, spices, grains
- **freezer** - Frozen vegetables, meat, prepared meals

### Image Requirements
- Format: JPEG, PNG, or WebP
- Size: Up to 10MB
- Content: Clear view of food items

### What Gets Detected
The AI identifies:
- Fresh produce (vegetables, fruits)
- Proteins (meat, fish, eggs, dairy)
- Grains and staples (rice, pasta, bread)
- Canned goods and packaged foods
- Condiments and sauces

## 🔧 API Endpoint

### POST /v1/capture/detect

**Request:**
- `image`: Image file (multipart/form-data)
- `category`: String - "fridge", "pantry", or "freezer"

**Response:**
```json
{
  "detected": [
    {
      "ingredient_id": "ING:chicken_breast",
      "confidence": 0.95,
      "source_category": "fridge"
    },
    {
      "ingredient_id": "ING:broccoli",
      "confidence": 0.88,
      "source_category": "fridge"
    }
  ],
  "staples_assumed": [
    "ING:salt",
    "ING:olive_oil",
    "ING:black_pepper"
  ],
  "conf_threshold": 0.60
}
```

## 🛠️ Technical Details

### Architecture
- **Vision Provider**: `@ftm/vision` package with OpenAI integration
- **API Server**: Fastify-based server with multipart file handling
- **Image Processing**: Base64 encoding for OpenAI API compatibility

### Dependencies
- `openai`: OpenAI API client
- `@fastify/multipart`: File upload handling
- TypeScript interfaces for type safety

### Confidence Threshold
- Default: 0.60 (60%)
- Only ingredients above this threshold are returned
- Helps filter out uncertain detections

## 🧪 Testing

### Manual Testing
1. Take photos of your food storage areas
2. Use the API endpoint with different categories
3. Verify detected ingredients match what's visible

### Test Script
```bash
# Test the OpenAI API connection
pnpm test:vision
```

## 🔒 Security Notes

- API key is stored in environment variables
- File size is limited to 10MB
- Images are processed but not stored permanently
- Consider rate limiting for production use

## 🚧 Troubleshooting

### Common Issues
1. **Terminal launch failures**: Try restarting VS Code or using external terminal
2. **API key errors**: Verify your OpenAI API key is correct
3. **Image processing errors**: Check file format and size
4. **Build errors**: Ensure all packages are built with `pnpm build`

### Debug Mode
Enable detailed logging by setting:
```bash
export DEBUG=*
```

## 🔮 Future Enhancements

- Support for multiple images per request
- Ingredient quantity estimation
- Expiration date detection
- Nutritional information lookup
- Recipe suggestions based on detected ingredients

## 📚 Resources

- [OpenAI Vision API Documentation](https://platform.openai.com/docs/guides/vision)
- [Fastify Multipart Documentation](https://github.com/fastify/fastify-multipart)
- [Project Structure Documentation](./docs/STRUCTURE.md)
