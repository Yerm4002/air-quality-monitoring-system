# Web-Based Air Quality Monitoring System

### Software Engineering Project

## Overview

This project is a **Web-Based Air Quality Monitoring System** designed for the Environmental Institute **“Kemal Kapetanović” in Zenica**.
The goal of the system is to provide an interactive platform for **monitoring, validating, analyzing, and visualizing air quality data** collected from monitoring stations across the **Zenica-Doboj Canton**.

The application allows citizens to view current air quality information and historical trends, while scientists and institute workers can manage monitoring stations, validate incoming data, and generate analytical reports.

Due to legal restrictions preventing direct integration with official monitoring stations, the project simulates the data acquisition process using a separate database that mimics monitoring stations and periodically transfers data to the main system database.

---

# System Architecture

The system is divided into four main components:

1. **Simulated Monitoring Stations**
2. **Backend API**
3. **Database**
4. **Frontend Web Application**

### Data Flow

1. Monitoring stations (simulated) generate pollutant measurements.
2. A data transfer service periodically sends the data to the main system database.
3. The backend validates and processes the data.
4. The frontend displays the processed data through maps, charts, and statistics.

---

# Main Features

## Public Web Interface

The public part of the platform allows users to explore air quality data without logging in.

Features include:

* Interactive map displaying monitoring stations
* Current **Air Quality Index (AQI)** by city
* Detailed pollutant measurements
* Historical data visualization through charts
* Downloadable reports
* Station-based pollutant analysis

Users can click on a station on the map to see:

* Station name
* Location
* Current AQI
* Current pollutant values
* Historical data trends

---

## Admin Dashboard

The system includes an **admin dashboard** accessible only to authenticated users such as scientists and institute staff.

The dashboard supports **role-based access control**.

### User Roles

* **Admin**
* **Scientist**
* **Worker**

### Admin Dashboard Features

* Data validation system
* Monitoring station management
* Statistical analysis
* Report generation
* User management

### Data Validation

Scientists and institute workers can review incoming measurements and:

* Accept measurements
* Reject measurements
* Correct suspicious values

This process ensures that only validated data is used for statistics and reports.

---

# Data Simulation

Because direct integration with real monitoring stations is restricted, the project simulates data acquisition.

The simulation works as follows:

1. A separate database represents monitoring stations.
2. Pollutant data is generated or stored there.
3. A script periodically transfers the data to the main database.
4. The backend processes the data as if it came from real monitoring stations.

This approach replicates realistic system behavior.

---

# Technology Stack

## Frontend

* **React**
* **Vite**
* **Leaflet** (interactive maps)
* **Chart.js or Recharts** (data visualization)
* **Axios** (API communication)

## Backend

* **Node.js**
* **Express.js**
* REST API architecture

## Database

* **PostgreSQL**

The database stores:

* monitoring stations
* pollutant definitions
* measurements
* validated data
* statistical summaries
* users
* generated reports

---

# Database Structure

Main tables include:

### Users

Stores authenticated users who can access the admin dashboard.

Fields include:

* id
* name
* email
* password
* role

---

### Stations

Stores information about monitoring stations.

Fields include:

* station_id
* station_name
* city
* latitude
* longitude
* installation_date
* status

---

### Pollutants

Defines pollutants monitored by the system.

Examples:

* PM10
* PM2.5
* NO2
* SO2
* CO
* O3

---

### Measurements

Stores raw measurements received from stations.

Fields include:

* measurement_id
* station_id
* pollutant_id
* value
* timestamp
* validation_status

---

### Validations

Stores validation records performed by scientists.

Fields include:

* validation_id
* measurement_id
* validated_by
* validated_value
* validation_time
* status

---

### Daily Statistics

Stores aggregated daily statistics.

Fields include:

* date
* station_id
* pollutant_id
* daily_average
* daily_min
* daily_max

---

### AQI Values

Stores calculated Air Quality Index values for each station.

---

### Reports

Stores generated reports and export files.

---

# System Modules

## Frontend Module

Responsible for:

* map visualization
* charts and statistics
* user interface
* API communication

---

## Backend Module

Responsible for:

* receiving data
* validating measurements
* calculating AQI
* generating statistics
* exposing REST API endpoints

---

## Data Simulation Module

Responsible for:

* generating monitoring station data
* simulating real station communication
* transferring data to the main system database

---

## Admin Module

Responsible for:

* validating measurements
* managing stations
* generating reports
* managing users

---

# Project Team Structure

The project is developed by a team of **four members**.

Possible role distribution:

### Frontend Developer

Responsible for:

* UI design
* interactive map
* charts and data visualization

### Backend Developer

Responsible for:

* API development
* business logic
* AQI calculations

### Database & Data Simulation Developer

Responsible for:

* database schema
* station simulation
* data transfer scripts

### Admin Dashboard & Reports Developer

Responsible for:

* admin interface
* validation system
* report generation

---
---

# Machine Learning Forecast Module

## Overview

The system includes an **LSTM-based air quality forecast module** that predicts pollutant concentrations up to **72 hours in advance** for monitoring stations across Zenica-Doboj Canton.

## How It Works

1. The ML service fetches the last 72 hours of measurements from the database.
2. Data is preprocessed and scaled using a trained MinMaxScaler.
3. The LSTM model generates a 72-hour hourly forecast for each station and pollutant.
4. The Node.js backend proxies the forecast via `/api/forecast`.
5. The frontend displays predictions for Day +1, Day +2, and Day +3.

## Model Details

* **Architecture**: LSTM neural network
* **Input**: 72-hour historical window with 46 features (pollutants, meteorological data, and cyclic time encodings)
* **Output**: 72-hour forecast for supported pollutant-station combinations
* **Training data**: Historical measurements from monitoring stations in Zenica-Doboj Canton
* **Framework**: TensorFlow / Keras

## Stations and Pollutants Covered

| Station  | PM10 | NO₂ | SO₂ |
| -------- | ---- | --- | --- |
| Zenica-1 | Yes  | Yes | Yes |
| Zenica-2 | Yes  | Yes | Yes |
| Zenica-3 | No   | Yes | Yes |
| Zenica-4 | No   | Yes | No  |
| Zenica-5 | No   | No  | Yes |
| Visoko   | Yes  | No  | Yes |
| Maglaj   | Yes  | No  | No  |

## AQI Index Calculation

The forecast page calculates the **European Air Quality Index (EAQI)** based on predicted pollutant values using pollutant-specific breakpoints.

If one or more of the required pollutants (PM10, NO₂, SO₂) is unavailable for a station, the AQI is marked as incomplete using `*`.

## Technology Stack

* **Python**
* **Flask**
* **TensorFlow / Keras**
* **scikit-learn**
* **Supabase**

## Running the ML Service

```bash
cd ml
python app.py
```

The ML service runs on `http://127.0.0.1:5000` and should be started together with the Node.js backend in order for forecast endpoints to work correctly.


# Future Improvements

Possible future extensions of the system include:

* Air pollution prediction using machine learning (IMPLEMENTED)
* Email or SMS alerts when pollution exceeds safe levels
* Mobile application version
* Weather data integration
* Real-time station integration

---

# Purpose of the Project

This project demonstrates the design and development of a **full-stack environmental monitoring platform**, integrating:

* data acquisition
* data validation
* statistical analysis
* interactive visualization
* multi-user administration

It serves as a practical implementation of software engineering concepts including **system architecture, database design, full-stack development, and role-based access control**.
