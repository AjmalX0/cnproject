# QuizFest - Quiz & Survey Platform

A modern, real-time quiz and survey platform built with HTML, CSS, JavaScript, and Firebase.

## Features

### For Hosts/Creators
- **Create Quizzes & Surveys**: Build custom quizzes with multiple-choice questions
- **Unique Quiz Codes**: Each quiz gets a unique 6-character code for sharing
- **Real-time Analytics**: Track participant performance and quiz statistics
- **Dashboard**: View all your quizzes, participants, and analytics
- **Manage Quizzes**: Activate/deactivate, delete, or view responses
- **Leaderboard**: See top performers across all your quizzes

### For Participants
- **Join with Code**: Enter a 6-digit code to join any quiz
- **Timed Quizzes**: Optional time limits for competitive quizzes
- **Instant Results**: See your score and performance immediately
- **Submission History**: View all your past quiz attempts
- **Dashboard**: Track your progress and scores

## Project Structure

```
Chundappii/
├── index 2.html          # Main landing page
├── quizfest.html         # Alternative landing page
├── signup.html           # User registration
├── login.html            # User login
├── host2.html            # Host dashboard
├── participants1.html    # Participant dashboard
├── dashboard1.html       # General dashboard
├── create form.html      # Quiz creation form
├── form take.html        # Quiz taking interface
├── thanks.html           # Submission confirmation
│
└── js/
    ├── firebase-config.js              # Firebase initialization
    ├── auth.js                         # Authentication functions
    ├── quiz-manager.js                 # Quiz CRUD operations
    ├── analytics.js                    # Analytics & statistics
    ├── signup-handler.js               # Signup page logic
    ├── login-handler.js                # Login page logic
    ├── create-quiz-handler.js          # Quiz creation logic
    ├── take-quiz-handler.js            # Quiz taking logic
    ├── host-dashboard-handler.js       # Host dashboard logic
    └── participant-dashboard-handler.js # Participant dashboard logic
```

## Firebase Configuration

The app uses Firebase for:
- **Authentication**: User signup/login with email and password
- **Firestore Database**: Storing quizzes, user data, and responses
- **Analytics**: Tracking usage and performance

### Database Structure

#### Collections

**users**
```javascript
{
  uid: string,
  email: string,
  displayName: string,
  role: "creator" | "participant",
  createdAt: timestamp,
  quizzesCreated: number,
  quizzesTaken: number
}
```

**quizzes**
```javascript
{
  title: string,
  description: string,
  type: "quiz" | "survey",
  creatorId: string,
  creatorName: string,
  quizCode: string (6 chars),
  questions: [
    {
      text: string,
      options: string[],
      correctAnswer: number,
      type: string
    }
  ],
  createdAt: timestamp,
  isActive: boolean,
  participantCount: number,
  timeLimit: number | null,
  settings: {
    showResults: boolean,
    allowRetake: boolean,
    shuffleQuestions: boolean
  }
}
```

**responses**
```javascript
{
  quizId: string,
  quizCode: string,
  quizTitle: string,
  userId: string,
  userName: string,
  userEmail: string,
  responses: number[],
  score: number | null,
  totalQuestions: number,
  percentage: string | null,
  submittedAt: timestamp,
  status: "Passed" | "Failed" | "Completed"
}
```

## Setup Instructions

### 1. Firebase Setup
The Firebase configuration is already set up in `js/firebase-config.js`:
- Project ID: cnproject-d1a6a
- Authentication: Email/Password enabled
- Firestore Database: Created with proper indexes

### 2. Enable Firestore Indexes
Run these Firestore indexes for optimal performance:
- Collection: `quizzes`, Fields: `creatorId (Ascending)`, `createdAt (Descending)`
- Collection: `responses`, Fields: `userId (Ascending)`, `submittedAt (Descending)`
- Collection: `responses`, Fields: `quizId (Ascending)`, `submittedAt (Descending)`

### 3. Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read their own data
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Anyone can read quizzes, only creators can write
    match /quizzes/{quizId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
        resource.data.creatorId == request.auth.uid;
    }
    
    // Users can read their own responses, creators can read quiz responses
    match /responses/{responseId} {
      allow read: if request.auth != null && (
        resource.data.userId == request.auth.uid ||
        get(/databases/$(database)/documents/quizzes/$(resource.data.quizId)).data.creatorId == request.auth.uid
      );
      allow create: if request.auth != null;
    }
  }
}
```

### 4. Running the Application

1. **Local Development**:
   - Simply open `index 2.html` in a modern browser
   - Or use a local server: `python -m http.server 8000`
   - Navigate to `http://localhost:8000`

2. **Testing Flow**:
   - Go to `signup.html` to create an account
   - Choose role: Creator or Participant
   - Login via `login.html`
   - **Creators**: Redirected to `host2.html` → Create quizzes
   - **Participants**: Redirected to `participants1.html` → Join quizzes

## User Flows

### Host Flow
1. Sign up as "Creator"
2. Land on Host Dashboard (`host2.html`)
3. Click "Create New" → `create form.html`
4. Fill quiz details, add questions with correct answers
5. Submit → Get unique quiz code
6. Share code with participants
7. View responses and analytics in dashboard

### Participant Flow
1. Sign up as "Participant"
2. Land on Participant Dashboard (`participants1.html`)
3. Click "Join Quiz" → `form take.html`
4. Enter 6-digit quiz code
5. Take quiz (timed if enabled)
6. Submit answers
7. View results → `thanks.html`
8. See submission history in dashboard

## Key Functions

### Authentication (`auth.js`)
- `signUp(email, password, fullName, role)` - Create new user
- `signIn(email, password)` - Login user
- `logout()` - Sign out user
- `getCurrentUserData()` - Get user profile
- `checkAuthState(callback)` - Monitor auth state
- `redirectBasedOnRole()` - Route based on user role

### Quiz Management (`quiz-manager.js`)
- `createQuiz(quizData)` - Create new quiz
- `getQuizByCode(quizCode)` - Find quiz by code
- `getQuizById(quizId)` - Get quiz details
- `getUserQuizzes()` - Get creator's quizzes
- `submitQuizResponse(quizId, responses, quizCode)` - Submit answers
- `getUserSubmissions()` - Get participant's submissions
- `getQuizResponses(quizId)` - Get all quiz responses
- `deleteQuiz(quizId)` - Delete quiz
- `updateQuizStatus(quizId, isActive)` - Toggle quiz status

### Analytics (`analytics.js`)
- `getHostDashboardStats()` - Host statistics
- `getParticipantDashboardStats()` - Participant statistics
- `getQuizAnalytics(quizId)` - Detailed quiz analytics
- `getLeaderboard(quizId)` - Top performers

## Features Implemented

✅ User authentication (signup/login)
✅ Role-based access (Host vs Participant)
✅ Quiz creation with multiple questions
✅ Unique quiz code generation
✅ Real-time quiz taking
✅ Automatic scoring
✅ Instant results
✅ Dashboard analytics
✅ Leaderboard
✅ Response tracking
✅ Quiz management (activate/deactivate/delete)
✅ Timed quizzes
✅ Responsive design

## Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **CSS Framework**: TailwindCSS
- **Backend**: Firebase
  - Authentication
  - Firestore Database
  - Analytics
- **Module System**: ES6 Modules

## Browser Compatibility

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Requires JavaScript enabled
- Requires modern ES6+ support

## Notes

- All quiz codes are 6 characters, uppercase alphanumeric
- Passing score is 50% or above
- Quiz time limit is 5 minutes by default (300 seconds)
- All timestamps use server timestamp for consistency
- Real-time updates via Firestore listeners

## Future Enhancements

- Image/video support in questions
- Multiple question types (true/false, fill-in-blank, etc.)
- Quiz categories and tags
- Export results to CSV/PDF
- Email notifications
- Social sharing
- Mobile app version
- Real-time multiplayer quiz sessions
- Question bank/templates
- Advanced analytics with charts

## Support

For issues or questions, refer to Firebase documentation:
- [Firebase Auth](https://firebase.google.com/docs/auth)
- [Firestore](https://firebase.google.com/docs/firestore)
- [Firebase Console](https://console.firebase.google.com)
