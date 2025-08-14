# Enhanced Vision Model Testing Guide

This guide covers testing the improved OpenAI Vision-based ingredient detection system with enhanced features.

## 🚀 What's New in the Enhanced Vision Model

### Enhanced Features
- **Category-specific prompts** for better recognition accuracy
- **Freshness indicators** (fresh, frozen, canned, dried, unknown)
- **Quantity estimation** for detected ingredients
- **Better JSON parsing** with fallback extraction
- **Image format detection** (JPEG, PNG, WebP)
- **Grouped results** by freshness type
- **Summary statistics** and confidence analysis
- **Improved error handling** and logging

### Enhanced Response Format
```json
{
  "detected": [
    {
      "ingredient_id": "ING:chicken_breast",
      "confidence": 0.95,
      "source_category": "fridge",
      "display_name": "Chicken Breast",
      "quantity_estimate": "2 packages",
      "freshness_indicator": "fresh"
    }
  ],
  "grouped_by_freshness": {
    "fresh": [...],
    "frozen": [...],
    "canned": [...],
    "dried": [...],
    "unknown": [...]
  },
  "summary": {
    "total_items": 8,
    "average_confidence": 0.87,
    "confidence_threshold": 0.6,
    "category": "fridge"
  },
  "staples_assumed": [...],
  "conf_threshold": 0.6
}
```

## 🧪 Testing the Enhanced Model

### 1. Test API Connection
```bash
# Test basic API functionality
pnpm test:enhanced

# Test original functionality
pnpm test:vision
```

### 2. Test with Real Images

#### Fridge Testing
- **Best images**: Clear view of refrigerator contents
- **Focus on**: Fresh produce, dairy, meat, leftovers
- **Expected results**: High confidence for clear items, freshness indicators

#### Pantry Testing
- **Best images**: Well-lit shelf views
- **Focus on**: Dry goods, canned foods, spices, grains
- **Expected results**: Dried/canned indicators, package recognition

#### Freezer Testing
- **Best images**: Clear view of frozen items
- **Focus on**: Frozen vegetables, meat, prepared meals
- **Expected results**: Frozen indicators, package recognition

### 3. Test Image Quality Variations

#### High Quality (Recommended)
- Good lighting
- Clear focus
- Items not overlapping
- Labels visible
- High resolution (2MB+)

#### Medium Quality
- Moderate lighting
- Some overlap
- Partial labels
- Medium resolution (500KB-2MB)

#### Low Quality (Test Edge Cases)
- Poor lighting
- Heavy overlap
- No visible labels
- Low resolution (<500KB)

## 📊 Testing Scenarios

### Scenario 1: Well-Stocked Fridge
**Image**: Clear fridge with various items
**Expected**: 10-20 ingredients detected
**Confidence**: 0.8+ for most items
**Freshness**: Mostly "fresh" indicators

### Scenario 2: Mixed Pantry
**Image**: Shelves with dry goods and canned items
**Expected**: 15-25 ingredients detected
**Confidence**: 0.7+ for packaged items
**Freshness**: Mix of "dried" and "canned"

### Scenario 3: Freezer Contents
**Image**: Frozen foods and ice cream
**Expected**: 8-15 ingredients detected
**Confidence**: 0.8+ for clear packages
**Freshness**: Mostly "frozen" indicators

### Scenario 4: Edge Cases
**Image**: Poor lighting, overlapping items
**Expected**: 5-10 ingredients detected
**Confidence**: 0.6-0.8 range
**Freshness**: Mix of indicators

## 🔍 Validation Checklist

### Response Validation
- [ ] Response is valid JSON
- [ ] `detected` array contains items
- [ ] Each item has required fields
- [ ] Confidence scores are 0.0-1.0
- [ ] Freshness indicators are valid
- [ ] Category matches request
- [ ] Summary statistics are accurate

### Ingredient Validation
- [ ] Ingredient IDs follow ING:pattern
- [ ] Display names are human-readable
- [ ] Quantity estimates are reasonable
- [ ] Confidence correlates with image quality
- [ ] No duplicate ingredients
- [ ] Freshness indicators match category

### Error Handling
- [ ] Invalid images return appropriate errors
- [ ] Missing fields handled gracefully
- [ ] API errors provide useful details
- [ ] Timeout handling works
- [ ] Rate limiting respected

## 🛠️ Testing Tools

### 1. Enhanced Test Script
```bash
pnpm test:enhanced
```
Tests the new features and provides examples.

### 2. Curl Testing
```bash
# Test with a fridge image
curl -X POST http://localhost:4000/v1/capture/detect \
  -F "image=@fridge-test.jpg" \
  -F "category=fridge"

# Test with a pantry image
curl -X POST http://localhost:4000/v1/capture/detect \
  -F "image=@pantry-test.jpg" \
  -F "category=pantry"
```

### 3. Postman/Insomnia
- Set method to POST
- URL: `http://localhost:4000/v1/capture/detect`
- Body: form-data
- Fields: `image` (file), `category` (text)

## 📈 Performance Testing

### Response Time Targets
- **Small images** (<1MB): <5 seconds
- **Medium images** (1-5MB): <10 seconds
- **Large images** (5-10MB): <15 seconds

### Accuracy Targets
- **High quality images**: 90%+ ingredient recognition
- **Medium quality images**: 80%+ ingredient recognition
- **Low quality images**: 60%+ ingredient recognition

### Confidence Distribution
- **High confidence** (0.9+): 40-60% of items
- **Medium confidence** (0.7-0.9): 30-50% of items
- **Low confidence** (0.6-0.7): 10-20% of items

## 🚧 Troubleshooting

### Common Issues

1. **Low Detection Rate**
   - Check image quality and lighting
   - Ensure items are clearly visible
   - Try different angles or lighting

2. **High Confidence but Wrong Items**
   - Review the system prompts
   - Check for similar-looking items
   - Verify category selection

3. **JSON Parsing Errors**
   - Check OpenAI API response format
   - Verify response_format setting
   - Review error logs for details

4. **Slow Response Times**
   - Check image size (should be <10MB)
   - Verify OpenAI API status
   - Check network connectivity

### Debug Mode
Enable detailed logging:
```bash
export DEBUG=*
export OPENAI_LOG=debug
```

## 🎯 Success Criteria

### Minimum Viable Product
- [ ] Detects 5+ ingredients from clear images
- [ ] Confidence scores are reasonable
- [ ] Freshness indicators are accurate
- [ ] JSON response is valid
- [ ] Error handling works

### Enhanced Features
- [ ] Category-specific prompts improve accuracy
- [ ] Quantity estimation works
- [ ] Grouped results are useful
- [ ] Summary statistics are accurate
- [ ] Image format detection works

### Production Ready
- [ ] Handles various image qualities
- [ ] Robust error handling
- [ ] Consistent response format
- [ ] Good performance under load
- [ ] Comprehensive logging

## 🔮 Future Testing

### Planned Enhancements
- Multiple image support
- Ingredient quantity estimation
- Expiration date detection
- Nutritional information lookup
- Recipe suggestions

### Testing Considerations
- Load testing with multiple requests
- Different image formats and sizes
- Various lighting conditions
- Edge case scenarios
- Performance benchmarking
