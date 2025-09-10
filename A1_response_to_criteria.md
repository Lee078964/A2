Assignment 1 - REST API Project - Response to Criteria
================================================

Overview
------------------------------------------------

- **Name:** Elie Basimise Mwandu
- **Student number:** n12077623
- **Application name:** myVideoConv
- **Two line description:** myVideoConv is a RESTful API service that allows authenticated users to upload video files, automatically transcode them to a standard 720p MP4 format, and manage their video library. Authentication is secured using JWT tokens, and the application is fully containerised for deployment on AWS EC2.


Core criteria
------------------------------------------------

### Containerise the app

- **ECR Repository name:**elievid-conv
- **Video timestamp:**0:12
- **Relevant files:**
    - `/Dockerfile`

### Deploy the container

- **EC2 instance ID:**i-056f28a144ac3e3af
- **Video timestamp:**0:34

### User login

- **One line description:**user authentication is handled via POST request to the /auth/login endpoint. For development purposes, a hardcoded user database is implemented in middleware/users.js. Upon successful login with a username and password, the server generates a JWT.
- **Video timestamp:**1:05
- **Relevant files:**
    - `/middleware/auth.js`
    - `/middleware/users.js`
    - `/routes/auth.js`

### REST API

- **One line description:**The API provides a comprehensive set of RESTful endpoints for all required operations.
- **Video timestamp:**1:32
- **Relevant files:**
    - `/routes/auth.js`
    - `/routes/videos.js`

### Data types

- **One line description:**
- **Video timestamp:**
- **Relevant files:**
    - 

#### First kind

- **One line description:**the video files uploaded by users
- **Type:**unstructured
- **Rationale:**video files are binary data stored in filesystem for processing.
- **Video timestamp:**1:50
- **Relevant files:**
    - `/routes/videos.js`
    - /uploads/

#### Second kind

- **One line description:**video metadata (filename, owner, formats, status)
- **Type:**structured
- **Rationale:**Metadata stored in JSON database (LowDB) to always track the existence of ownership and processing state.
- **Video timestamp:**2:10
- **Relevant files:**
  - `/db.js`

### CPU intensive task

 **One line description:**the core CPU intensive task is video transcoding, accomplished using the FFmpeg command line tool. Upon a successful upload, the application spawns a child process to  execute FFmpeg, converting the uploaded video to a 720p MP4 format. This process runs asynchronously to avoid blocking the main API thread.
- **Video timestamp:** 2:36
- **Relevant files:**
    - `/routes/videos.js`

### CPU load testing

 **One line description:**Load test script repeatedly triggers transcoding to simulate sustained CPU load.
- **Video timestamp:** 3:05
- **Relevant files:**
    - `/load-test.js`

Additional criteria
------------------------------------------------

### Extensive REST API features

- **One line description:** the API implements extensive error handling, returning meaningful error messages and correct HTTP status codes for various scenarios. The codebase is locally separated into dedicated middleware and route files, promoting clean code architecture and maintainability.
- **Video timestamp:**3:40
- **Relevant files:**
    - `/routes/videos.js`
    - `/middleware/auth.js`

### External API(s)

- **One line description:** Not attempted
- **Video timestamp:**
- **Relevant files:**
    - 

### Additional types of data

- **One line description:** Not attempted
- **Video timestamp:**
- **Relevant files:**
    - 

### Custom processing

- **One line description:** Not attempted
- **Video timestamp:**
- **Relevant files:**
    - 

### Infrastructure as code

- **One line description:** Dockerfile builds app image; deployable on AWS EC2 via ECR.
- **Video timestamp:**0:12
- **Relevant files:**
    - `/Dockerfile`

### Web client

- **One line description:**
- **Video timestamp:**
- **Relevant files:**
    -   

### Upon request

- **One line description:** Not attempted
- **Video timestamp:**
- **Relevant files:**
    - 