# 🚀 AI Chat Feature - Deployment & Testing Guide

## Prerequisites

### Backend Requirements
- Node.js installed
- MongoDB connection configured
- Environment variables set on Render

### Frontend Requirements
- React Native development environment
- Expo CLI installed
- iOS/Android emulator or physical device

## Environment Configuration

### Already Configured on Render
```env
EMAIL_SERVICE=gmail
EMAIL_USER=musicapp.sptunes.service@gmail.com
EMAIL_PASSWORD=fibqxswvzzmocvdy
APP_NAME=SPTunes
FRONTEND_URL=http://localhost:8081
JWT_SECRET=adsjfla213123123
REFRESH_TOKEN_SECRET=adsjfla213123123_refresh
SENDGRID_API_KEY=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
SENDGRID_FROM_EMAIL=musicapp.sptunes.service@gmail.com
GEMINI_API_KEY=AIzaSyC9ptbbiIsWLalN71DEHvdiwdYrbjdOgcU
```

## Backend Deployment

### Step 1: Install Dependencies
```bash
cd api
npm install
```

The `@google/generative-ai` package is already included in `package.json`.

### Step 2: Verify Routes
The chat route is automatically loaded in `api/index.js`:
```javascript
const chatRoutes = require("./routes/chat");
app.use("/api/chat", chatRoutes);
```

### Step 3: Test API Locally
```bash
cd api
npm start
```

Test endpoint:
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Tìm bài hát của Sơn Tùng M-TP"}'
```

### Step 4: Deploy to Render
Since your backend is already on Render:
1. Push changes to your Git repository
2. Render will automatically deploy
3. Verify deployment at: https://music-moblie-app.onrender.com

## Frontend Deployment

### Step 1: Install Dependencies
```bash
cd frontend
npm install
```

No new dependencies needed - all packages already installed.

### Step 2: Verify Configuration
Check `frontend/constants/Api.ts`:
```typescript
export const API_URL = "https://music-moblie-app.onrender.com/api";
```

### Step 3: Run Development Server
```bash
cd frontend
npm start
```

### Step 4: Test on Device
```bash
# For iOS
npm run ios

# For Android
npm run android

# For Web (testing only)
npm run web
```

## Testing Checklist

### Backend Tests

#### 1. Chat Endpoint Test
```bash
# Test basic chat
curl -X POST https://music-moblie-app.onrender.com/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Xin chào"}'

# Test song search
curl -X POST https://music-moblie-app.onrender.com/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Tìm bài hát Muộn Rồi Mà Sao Còn"}'

# Test artist search
curl -X POST https://music-moblie-app.onrender.com/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Cho tôi biết về Sơn Tùng M-TP"}'
```

#### 2. Suggestions Endpoint Test
```bash
curl https://music-moblie-app.onrender.com/api/chat/suggestions
```

Expected response:
```json
{
  "suggestions": [
    "🎵 Gợi ý bài hát hot nhất",
    "🎤 Tìm bài hát của Sơn Tùng M-TP",
    ...
  ]
}
```

### Frontend Tests

#### 1. UI Tests
- [ ] AI button appears on home screen
- [ ] AI button appears on search screen
- [ ] Button has pulsing animation
- [ ] Button has glow effect
- [ ] Tapping button navigates to chat

#### 2. Chat Screen Tests
- [ ] Empty state displays correctly
- [ ] Welcome message shows
- [ ] Suggestions chips display
- [ ] Can tap suggestions
- [ ] Input field works
- [ ] Send button enables when typing
- [ ] Messages appear in correct order

#### 3. Functionality Tests
- [ ] Send message to AI
- [ ] Receive AI response
- [ ] Search for songs
- [ ] Song cards display correctly
- [ ] Tapping song plays music
- [ ] Artist cards display
- [ ] Tapping artist navigates to profile
- [ ] Loading indicator appears
- [ ] Error handling works

#### 4. Integration Tests
- [ ] Songs play through AudioContext
- [ ] Navigation works correctly
- [ ] Back button returns to previous screen
- [ ] Chat persists during session
- [ ] Multiple conversations work

## Manual Testing Script

### Test Case 1: Basic Greeting
1. Open chat
2. Type: "Xin chào"
3. Verify: AI responds with greeting

### Test Case 2: Song Search
1. Type: "Tìm bài hát Muộn Rồi Mà Sao Còn"
2. Verify: Song card appears
3. Tap song card
4. Verify: Song plays

### Test Case 3: Artist Search
1. Type: "Cho tôi biết về Đen Vâu"
2. Verify: Artist info appears
3. Tap artist card
4. Verify: Navigate to artist page

### Test Case 4: Recommendations
1. Type: "Gợi ý bài hát hay"
2. Verify: Multiple song cards appear
3. Verify: Can play any song

### Test Case 5: Follow-up Questions
1. Type: "Tìm bài hát của Sơn Tùng"
2. Wait for response
3. Type: "Còn bài nào khác không?"
4. Verify: AI understands context

## Troubleshooting

### Backend Issues

#### Error: "Cannot find module '@google/generative-ai'"
```bash
cd api
npm install @google/generative-ai
```

#### Error: "GEMINI_API_KEY is not defined"
- Check `.env` file exists in `api/` folder
- Verify variable is set on Render
- Restart server after adding variable

#### Error: "Database connection failed"
- Check MongoDB URI is correct
- Verify network access in MongoDB Atlas
- Check firewall settings

### Frontend Issues

#### Error: "ChatContext is undefined"
```bash
# Verify ChatProvider wraps app in _layout.tsx
# Check imports are correct
```

#### Error: "Cannot connect to API"
- Check API_URL in `constants/Api.ts`
- Verify backend is running
- Check network permissions

#### Chat button not visible
- Check z-index in styles
- Verify component is imported
- Check positioning values

## Performance Optimization

### Backend
- Limit search results (currently 10 songs, 5 artists)
- Cache suggestions response
- Use database indexes for faster queries
- Implement rate limiting if needed

### Frontend
- Limit conversation history (currently 5 messages)
- Use FlatList for message rendering
- Optimize image loading
- Use native animations

## Monitoring

### Backend Logs
Check Render dashboard for:
- API errors
- Response times
- Database queries
- Gemini API calls

### Frontend
Monitor for:
- API call failures
- UI rendering issues
- Memory usage
- Animation performance

## Rollback Plan

If issues occur:

### Backend
1. Revert Git commit
2. Redeploy previous version on Render
3. Verify old API still works

### Frontend
1. Comment out chat route in `_layout.tsx`
2. Remove AIChatButton from screens
3. Test app without chat feature

## Security Checklist

- [ ] API key not exposed in frontend code
- [ ] Rate limiting configured (if needed)
- [ ] Input validation on backend
- [ ] Error messages don't leak sensitive info
- [ ] HTTPS used for all API calls
- [ ] User messages sanitized

## Go-Live Checklist

### Before Launch
- [ ] All tests passing
- [ ] Backend deployed to Render
- [ ] Environment variables set
- [ ] Database connection stable
- [ ] Gemini API quota sufficient
- [ ] Error handling tested
- [ ] UI looks good on all screen sizes
- [ ] Performance acceptable

### After Launch
- [ ] Monitor error logs
- [ ] Check API response times
- [ ] Gather user feedback
- [ ] Track usage metrics
- [ ] Plan improvements

## Support

### Issues
If you encounter issues:
1. Check backend logs on Render
2. Check frontend console logs
3. Verify API endpoints are accessible
4. Test with curl/Postman
5. Check environment variables

### Contact
- Developer: Via project repository
- API Issues: Check Render dashboard
- Gemini Issues: Google AI Studio

## Next Steps

After successful deployment:
1. Monitor user adoption
2. Collect feedback
3. Plan feature enhancements
4. Optimize performance
5. Add analytics

---

**Last Updated**: November 2025  
**Version**: 1.0.0  
**Status**: Ready for Production ✅

