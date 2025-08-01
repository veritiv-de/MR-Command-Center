# Veritiv Data Engineering Command Center

A modern, futuristic dashboard for monitoring data freshness and quality across Veritiv's data pipeline ecosystem.

## 🚀 Features

### MVP Features (Phase 1-5)
- **Dashboard with Freshness Status**: Real-time monitoring of data source freshness
- **Redshift Integration**: Pulls load metadata from Redshift system tables
- **Configuration UI**: Manage display names and SLA thresholds
- **Professional Futuristic Theme**: Modern UI with dark theme and blue accents
- **Responsive Design**: Auto-adjusts to single screen size
- **Manual Refresh**: Users can refresh dashboard data manually
- **Public Access**: No authentication required (Phase 1)

### Post-MVP Enhancements
- AWS Cognito-based authentication
- AI anomaly detection
- Data profiling and quality metrics
- Alerting (Teams, email)
- Microsoft Fabric integration
- Historical trends and analytics

## 🏗️ Architecture

```
React (Amplify Hosted) <--> API Gateway (REST) <--> Node.js Backend (Lambda)
         ^                                             |
         |                                             v
  Dashboard & Config UI                          Redshift & DynamoDB
```

### Frontend (React via Amplify)
- **Dashboard Page**: View data sources and freshness status with filtering
- **Config Page**: Editable configuration for data sources and SLA thresholds
- **Futuristic UI**: Professional dark theme with blue accents

### Backend (Node.js on Amplify Lambda)
- Pulls Redshift load metadata
- Evaluates freshness against SLA thresholds
- Returns JSON with status (fresh, stale, unknown)
- Stores configuration in DynamoDB

## 📁 Project Structure

```
command-center/
├── src/
│   ├── components/
│   │   ├── Header.js              # Navigation header
│   │   ├── DataTable.js           # Data freshness table
│   │   ├── FilterControls.js      # Filter and sort controls
│   │   ├── ConfigTable.js         # Configuration table
│   │   └── AddDataSourceModal.js  # Add new data source modal
│   ├── pages/
│   │   ├── Dashboard.js           # Main dashboard page
│   │   └── Configuration.js       # Configuration page
│   ├── services/
│   │   └── api.js                 # API service layer
│   ├── App.js                     # Main app component
│   ├── App.css                    # Main styles
│   ├── index.js                   # App entry point
│   └── index.css                  # Base styles
├── public/
│   └── index.html                 # HTML template
├── amplify-scripts/               # AWS Amplify build scripts
├── AWS-config/                    # AWS configuration files
├── dashboard-layout/              # UI wireframes and mockups
├── package.json                   # Dependencies and scripts
└── README.md                      # This file
```

## 🛠️ Technology Stack

- **Frontend**: React 18, React Router, Axios
- **Styling**: Custom CSS with futuristic theme
- **Icons**: Material Icons
- **Date Handling**: date-fns
- **Charts**: Recharts (for future trend visualization)
- **Backend**: Node.js, AWS Lambda, API Gateway
- **Database**: Amazon Redshift, DynamoDB
- **Hosting**: AWS Amplify
- **CI/CD**: AWS Amplify Build Pipeline

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn
- AWS CLI (for deployment)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd command-center
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm start
   ```

4. **Open in browser**
   Navigate to `http://localhost:3000`

### AWS Deployment

1. **Configure AWS Amplify**
   ```bash
   amplify init
   amplify add hosting
   amplify publish
   ```

2. **Deploy backend services**
   ```bash
   amplify add api
   amplify push
   ```

## 📊 Data Sources

The system monitors the following data sources in the Acquisition schema:

- **Arjay**: `acquisition.arjay_sales`
- **OPS**: `acquisition.ops_data`
- **PAX**: `acquisition.pax_orders`
- **AMPAC**: `acquisition.ampac_inventory`
- **Vivabox**: `acquisition.vivabox_sales`
- **Veritiv**: `acquisition.veritiv_core`

## 🎨 UI/UX Features

### Dashboard
- **Status Indicators**: Visual status with icons (fresh, stale, unknown)
- **Trend Visualization**: 30-day trend graphs
- **Filtering**: Show only stale data sources
- **Sorting**: By last loaded, name, or status
- **Responsive Table**: Auto-adjusts to screen size

### Configuration
- **Editable Fields**: Display names and SLA thresholds
- **Toggle Controls**: Enable/disable tracking per source
- **Add/Edit/Delete**: Full CRUD operations for data sources
- **Real-time Validation**: Form validation and error handling

## 🔧 Configuration

### Environment Variables
- `REACT_APP_API_URL`: API Gateway endpoint (auto-injected by Amplify)

### SLA Thresholds
- Default: 1 hour
- Configurable per data source
- Supports decimal values (e.g., 0.5 hours)

## 🚦 Status Definitions

- **Fresh**: Data loaded within SLA threshold
- **Stale**: Data loaded outside SLA threshold
- **Unknown**: No load record found or tracking disabled

## 📈 Roadmap Progress

- ✅ **Phase 1**: Setup - Amplify, GitHub, test Redshift conn
- ✅ **Phase 2**: Dashboard MVP - Show load freshness table
- ✅ **Phase 3**: Config MVP - Config UI, SLA logic
- 🔄 **Phase 4**: Full Integration - Backend logic, cookie prefs
- ⏳ **Phase 5**: Polish & Deploy - Styling, testing
- ⏳ **Post-MVP**: Cognito auth, AI module, alerts

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is proprietary to Veritiv Corporation.

## 🆘 Support

For technical support or questions, contact the Data Engineering team. 