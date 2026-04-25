# HeartSense - AI-Powered Heart Health Monitoring

HeartSense is an innovative health monitoring application that uses AI and smartphone cameras to measure heart rate through photoplethysmography (PPG). The app supports multiple measurement methods and includes emergency SOS functionality.

## Features

### Core Functionality
- **Multi-Method Heart Rate Measurement**
  - Finger PPG (rear camera) - Traditional method works on all devices
  - Face PPG (front camera) - Contactless measurement
  - Chest Auscultation - Multi-sensor integration for enhanced accuracy

- **AI-Powered Analysis**
  - Heart-Print training system with baseline measurements
  - Real-time anomaly detection
  - Rhythm analysis (normal, irregular, tachycardia, bradycardia)
  - Confidence scoring

- **Emergency SOS System**
  - Guardian contact setup (Green Corridor)
  - Automatic alerts on heart rate anomalies
  - Manual SOS trigger
  - Location sharing with emergency contacts
  - Medical information transmission

- **Health Dashboard**
  - Measurement history and statistics
  - Heart rate trends over time
  - Alert history and status
  - Real-time health overview

### User Flow

#### Phase 1: Setup & Personalization (Onboarding)
1. **Registration/Login** - Collect basic information (age, gender, medical history, blood type, allergies, medications)
2. **Guardian Setup** - Enter relative's phone number to activate SOS feature
3. **AI Training (Heart-Print)** - Perform 3 measurements while at rest for AI to learn normal heart rhythm

#### Phase 2: Measurement Process
1. **Select Method** - Choose between finger PPG, face PPG, or chest auscultation
2. **Condition Check** - AI scans brightness and hand/face position
3. **Measurement** - 60-second measurement with automatic flash activation
4. **Analysis** - AI processes data and provides results

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database for user data, measurements, and alerts
- **Mongoose** - ODM for MongoDB
- **Twilio** - SMS notifications for SOS alerts
- **JWT** - Authentication
- **Bcrypt.js** - Password hashing

### Frontend
- **React** - UI framework
- **React Router** - Navigation
- **React Query** - Data fetching and caching
- **TailwindCSS** - Styling
- **Lucide React** - Icons
- **Axios** - HTTP client

## Project Structure

```
splitwise/
├── backend/
│   ├── models/
│   │   ├── User.js              # User schema with medical data
│   │   ├── HeartRateMeasurement.js  # Heart rate measurements
│   │   └── SOSAlert.js          # Emergency alerts
│   ├── routes/
│   │   ├── auth.js              # Authentication endpoints
│   │   ├── measurements.js      # Measurement endpoints
│   │   └── sos.js               # SOS alert endpoints
│   ├── services/
│   │   ├── aiProcessor.js       # AI analysis logic
│   │   └── sosService.js        # SOS notification service
│   ├── middleware/
│   │   └── auth.js              # Authentication middleware
│   ├── server.js                # Main server file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── LoadingSpinner.js
│   │   ├── pages/
│   │   │   ├── Login.js
│   │   │   ├── Register.js      # With medical data collection
│   │   │   ├── Onboarding.js    # Onboarding flow
│   │   │   ├── GuardianSetup.js # SOS guardian setup
│   │   │   ├── HeartPrintTraining.js  # Baseline measurements
│   │   │   ├── Measurement.js   # Camera-based measurement
│   │   │   ├── Dashboard.js     # Health dashboard
│   │   │   └── Profile.js       # User profile management
│   │   ├── contexts/
│   │   │   └── AuthContext.js   # Authentication context
│   │   ├── services/
│   │   │   └── api.js           # API service layer
│   │   ├── App.js               # Main app with routing
│   │   ├── index.js             # Entry point
│   │   └── index.css            # Global styles
│   ├── public/
│   │   └── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
└── README.md
```

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```
MONGODB_URI=mongodb://localhost:27017/heartsense
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
PORT=5000
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
FRONTEND_URL=http://localhost:3000
```

5. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the frontend development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user with medical data
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/guardian` - Set guardian contact
- `PUT /api/auth/onboarding/complete` - Complete onboarding

### Measurements
- `POST /api/measurements` - Create heart rate measurement
- `GET /api/measurements` - Get user's measurements
- `GET /api/measurements/:id` - Get measurement by ID
- `GET /api/measurements/stats/overview` - Get measurement statistics

### SOS Alerts
- `POST /api/sos/trigger` - Trigger SOS alert
- `GET /api/sos` - Get user's SOS alerts
- `PUT /api/sos/:id/acknowledge` - Acknowledge alert
- `PUT /api/sos/:id/resolve` - Resolve alert

## Device Compatibility

HeartSense is designed to work on all devices with cameras:

- **Desktop Computers** - Works with webcams
- **Laptops** - Works with built-in cameras
- **Tablets** - Works with front and rear cameras
- **Smartphones** - Works with front and rear cameras

The application automatically detects device type and adjusts camera constraints accordingly.

## Camera Permissions

The application requires camera access for heart rate measurement. Users will be prompted to grant camera permissions when:
1. Starting a finger PPG measurement (rear camera)
2. Starting a face PPG measurement (front camera)

Camera access is only requested during measurement and is not used for any other purpose.

## Measurement Accuracy Tips

For best results:
1. Ensure adequate lighting (avoid direct sunlight or very dark environments)
2. Keep still during measurement
3. For finger PPG: Apply gentle pressure on camera lens
4. For face PPG: Keep face steady and well-lit
5. Complete Heart-Print training (3 baseline measurements) for AI accuracy

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Rate limiting on API endpoints
- Helmet.js for security headers
- CORS protection
- Input validation and sanitization

## Medical Disclaimer

HeartSense is a wellness monitoring tool and should not be used as a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider for medical concerns.

## Future Enhancements

- [ ] Real-time ECG integration
- [ ] Blood oxygen saturation (SpO2) measurement
- [ ] Blood pressure estimation
- [ ] Integration with health wearables
- [ ] Telemedicine consultation booking
- [ ] Advanced AI analytics and predictions
- [ ] Multi-language support
- [ ] Offline mode support

## Troubleshooting

### Camera Access Issues
- Ensure camera permissions are granted in browser settings
- Check if another application is using the camera
- Try refreshing the page and granting permissions again
- Ensure you're using HTTPS (required for camera access in production)

### Backend Connection Issues
- Verify MongoDB is running
- Check environment variables in `.env` file
- Ensure backend server is running on correct port
- Check firewall settings

## License

MIT License - See LICENSE file for details

## Support

For issues, questions, or contributions, please contact the development team.

---

**Built with ❤️ for better heart health monitoring**
