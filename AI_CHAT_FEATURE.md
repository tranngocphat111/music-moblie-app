# 🤖 AI Music Assistant - Feature Documentation

## Overview
The AI Music Assistant is an intelligent chat feature powered by Google's Gemini AI that helps users discover, search, and play music through natural conversation in Vietnamese.

## Features

### 🎵 Core Capabilities
- **Natural Language Search**: Search for songs, artists, and albums using conversational Vietnamese
- **Smart Recommendations**: Get personalized music suggestions based on mood, genre, or preference
- **Direct Playback**: Play songs directly from chat results
- **Artist Discovery**: Explore artists and their discography
- **Conversation History**: Maintains context for follow-up questions

### 🎨 User Interface
- **Beautiful Gradient Design**: Modern UI with smooth animations
- **Floating AI Button**: Easy access from home and search screens with pulsing animation
- **Message Bubbles**: Clear distinction between user and AI messages
- **Interactive Results**: Tap songs to play, tap artists to view their profiles
- **Quick Suggestions**: Pre-defined conversation starters for quick access

## Technical Architecture

### Backend (`api/routes/chat.js`)

#### Endpoints

1. **POST /api/chat**
   - Handles user messages and returns AI-generated responses
   - Searches database for relevant songs and artists
   - Uses Gemini Pro for natural language understanding
   
   ```javascript
   // Request
   {
     "message": "Tìm bài hát của Sơn Tùng M-TP",
     "conversationHistory": [...]
   }
   
   // Response
   {
     "message": "AI response text",
     "songs": [...],
     "artists": [...]
   }
   ```

2. **GET /api/chat/suggestions**
   - Returns pre-defined conversation starters
   - Helps users get started with the feature

#### AI Logic
- Analyzes user intent (search, recommendation, information)
- Performs database queries based on detected keywords
- Builds context from conversation history
- Generates natural, helpful responses in Vietnamese

### Frontend

#### Components

1. **ChatContext** (`frontend/contexts/ChatContext.tsx`)
   - Manages chat state and message history
   - Handles API communication
   - Provides `useChat` hook for easy access

2. **Chat Screen** (`frontend/app/chat/index.tsx`)
   - Main chat interface
   - Message display and input
   - Song/artist card rendering
   - Integration with AudioContext for playback

3. **AIChatButton** (`frontend/components/home/AIChatButton.tsx`)
   - Floating action button with animations
   - Pulsing and glowing effects
   - Quick access to chat

#### Styling
- **Colors**: 
  - Primary: `#1DB954` (Spotify green)
  - Background: `#0a0e27` (Dark blue)
  - Cards: `#1a1f3a` (Medium dark blue)
- **Animations**:
  - Button pulse effect
  - Glow animation
  - Smooth message transitions

## Usage Examples

### Search for Songs
```
User: "Tìm bài hát Muộn Rồi Mà Sao Còn"
AI: Responds with search results and song cards
```

### Discover Artists
```
User: "Cho tôi biết về Sơn Tùng M-TP"
AI: Provides artist info and their albums
```

### Get Recommendations
```
User: "Gợi ý bài hát hay nhất"
AI: Suggests 5 random popular songs
```

### Mood-based Search
```
User: "Cho tôi nghe nhạc ballad"
AI: Finds and displays ballad songs
```

## Integration Points

### AudioContext Integration
- Songs from chat can be played directly
- Uses existing `playSong()` function
- Maintains playback queue and state

### Navigation Integration
- Artist cards link to artist detail pages
- Seamless navigation back to main app

## Environment Variables

Required in `.env` (already configured on Render):
```env
GEMINI_API_KEY=AIzaSyC9ptbbiIsWLalN71DEHvdiwdYrbjdOgcU
```

## Database Integration

The feature uses existing MongoDB collections:
- **Songs**: For music search and playback
- **Artists**: For artist information and discovery

## API Endpoints Used

- `https://music-moblie-app.onrender.com/api/chat` - Chat endpoint
- `https://music-moblie-app.onrender.com/api/chat/suggestions` - Suggestions endpoint
- `https://music-moblie-app.onrender.com/api/songs` - Song data
- `https://music-moblie-app.onrender.com/api/artists` - Artist data

## User Flow

1. **Access**: User taps the floating AI button (✨ icon)
2. **Welcome**: Empty state shows features and suggestions
3. **Interact**: User sends a message or taps a suggestion
4. **Response**: AI analyzes and responds with relevant results
5. **Action**: User can:
   - Play songs directly
   - View artist profiles
   - Ask follow-up questions
   - Continue conversation

## Best Practices

### For Users
- Use natural Vietnamese language
- Be specific about what you're looking for
- Try different phrasings if results aren't perfect
- Use suggestions to explore features

### For Developers
- Keep conversation history limited (last 5 messages)
- Debounce API calls to prevent spam
- Handle errors gracefully with fallback messages
- Cache suggestions for better performance

## Future Enhancements

Potential improvements:
- [ ] Voice input support
- [ ] Playlist creation from chat
- [ ] Music theory education
- [ ] Lyrics search and display
- [ ] Share chat results
- [ ] Multi-language support (English)
- [ ] Sentiment analysis for mood recommendations
- [ ] Integration with user listening history

## Troubleshooting

### Chat not responding
- Check internet connection
- Verify GEMINI_API_KEY is set correctly
- Check backend logs for errors

### Songs not playing
- Verify AudioContext is properly initialized
- Check song audio_url is valid
- Ensure device audio is working

### UI issues
- Clear app cache and restart
- Check for console errors
- Verify all components are properly imported

## Performance Considerations

- Messages are stored in memory (cleared on app restart)
- Search results limited to 10 songs / 5 artists
- Conversation history limited to last 5 messages
- Animations use native driver for smooth 60fps

## Security

- API key stored in environment variables
- No sensitive user data stored in chat history
- All API calls use HTTPS
- Input validation on backend

## Credits

- **AI Model**: Google Gemini Pro
- **Design Inspiration**: Modern music streaming apps
- **Icons**: Expo Vector Icons (Ionicons)
- **Gradients**: Expo Linear Gradient

---

**Version**: 1.0.0  
**Last Updated**: November 2025  
**Maintained By**: SPTunes Development Team

