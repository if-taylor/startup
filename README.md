# LiveMyGospel

#### LINKS
[My Notes](notes.md)

[Website](https://startup.livemygospel.click)

[Modified Simon HTML deployed to my domain](https://simon.livemygospel.click)


LiveMyGospel is a personal planning application designed to help people organize their goals, tasks, schedules, and commitments in one place. It is inspired by the PreachMyGospel app that missionaries use in the field, but adapted and simplified for everyday use by regular people. It helps users turn larger goals into manageable plans, organize their daily schedule, and keep track of the everyday responsibilities and habits that they want to stay on top of.

### Elevator pitch

It is easy to have goals for how you want to live your life, but much harder to fit those goals into an already busy schedule, especially with the variability and unpredictability of life. LiveMyGospel helps everyday people, in particular returned missionaries, turn their ambitions into realistic plans by helping them connect short- and long-term goals with the tasks, milestones, schedules, and commitments needed to achieve them. LiveMyGospel gives you a place to organize your life around what you actually want to achieve.

### Design

The main screen of LiveMyGospel will be a daily schedule

![Daily schedule](public/schedule.png)

The tracking screen will allow users to have a quick overview of their goals and habits

![Tracking](public/tracking.png)

The planning screen allows users to view and manage their current goals and habits 

![Planning](public/planning.png)

The create/edit screen is used for creating or editing a specific goal or habit

![Create/Edit](public/create-edit.png)

Here is a diagram of how users can share and keep tabs on each other's goals for accountability

```mermaid
sequenceDiagram
    actor Josh
    actor Ben
    Josh->>Server: Complete goal milestone
    Server->>Database: Save progress
    Server-->>Josh: Updated progress
    Server -->>Ben: Updated progress
    Ben->>Server: Complete goal milestone
    Server->>Database: Save progress
    Server-->>Josh: Updated progress
    Server -->>Ben: Updated progress
```

### Key features

 - Create and manage personal goals 
 - Create and track recurring habits
 - Track progress towards goal completion and consistency of habits 
 - Share goals or habits with another user for accountability
 - See shared goal and habit progress updated in realtime
 - Create and manage events in a daily schedule
 - View the current weather alongside the daily schedule
 - Secure user accounts with login, registration, and logout (using HTTPS)

### Technologies

I am going to use the required technologies in the following ways.

- **HTML** - Provide the basic structure and organization for the three main screens of the application, including the daily schedule, goal and habit tracking displays, and list of current goals and habits.
- **CSS** - Style the application and make it responsive across different screen sizes. Make the application clear and intuitive to use with intentional and clean looking design.
- **React** - Provide the frontend components and user interaction for managing goals, habits, and events on the schedule. Handle the create/edit forms for goals and habits. React will also be used for routing between the different pages of the application and updating the interface as users interact with it.
- **Service** - Provide the backend functionality for the application through endpoints for registering, logging in, and logging out users, as well as creating, retrieving, editing, and deleting goals, habits, and scheduled events. The service will also retrieve weather information from [Open-Meteo](https://open-meteo.com/en/docs) weather API.
- **DB/Login** - Store goals, habits, scheduled events, and progress in the database. User authentication information will also be stored securely in the database.
- **WebSocket** - Provide realtime updates for shared goals and habits. When one user updates their progress, the change will be sent to other users sharing that goal or habit without requiring them to refresh the page.

## 🚀 Specification Deliverable

For this deliverable I did the following.

- [x] I completed the prerequisites for this deliverable (Git commit requirement)
- [x] Proper use of Markdown
- [x] A concise and compelling elevator pitch
- [x] Description of key features
- [x] Description of how you will use each technology including your 3rd party API and use of WebSocket
- [x] One or more rough sketches of your application. Images must be embedded in this file using Markdown image references.




> [!NOTE]
> This is a template for your startup application. You must modify this `README.md` file for each phase of your development. You only need to fill in the section for each deliverable when that deliverable is submitted in Canvas. Without completing the section for a deliverable, the TA will not know what to look for when grading your submission. Feel free to add additional information to each deliverable description, but make sure you at least have the list of rubric items and a description of what you did for each item.

> [!NOTE]
> If you are not familiar with Markdown then you should review the [documentation](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) before continuing.

## 🚀 AWS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] **Rented EC2 server** - Rented a t3.nano and have the instance up and running
- [x] **Leased domain name** - Leased the name livemygospel.click from NameCheap
- [x] **Server accessible** from my domain: [Link Here](https://livemygospel.click)

## 🚀 HTML deliverable

- [x] **Prerequisites** - I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **HTML pages** - Created pages for index (which has the dashboard and landing page), login, schedule, and planning
- [x] **Proper HTML element usage** - Used head, body, nav, main, header, footer, and other elements such as forms and sections
- [x] **Links** - Each page has a consistent navigation bar that allows the user to navigate between any page
- [x] **Text** - Each page has text representing the different content and elements on the page
- [x] **3rd party API placeholder** - Created a placeholder on my index.html page for where I will implement a 3rd-party weather API
- [x] **Images** - Added a logo next to the main title on the homepage
- [x] **Login placeholder** - Created a login page with placeholder for username display underneath. Home page also has a placeholder for displaying username (if user is logged in)
- [x] **DB data placeholder** - Specific goals, habits, and events will all be loaded from a database because they will be tied to an individual user. Added HTML comments on index, planning, and schedule pages for areas that the database will be used
- [x] **WebSocket placeholder** - Added a placeholder on index for where friends goals/habits will be shared live

## 🚀 CSS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Visually appealing colors and layout. No overflowing elements.** - Used shades of blue, gray, and white to make a consistent a visually appealing website. Used borders, containers, margins, and padding to create a sleek and intuitive layout
- [x] **Use of a CSS framework** - Used bootstrap for classes such as container, mt-4, p-4, and display
- [x] **All visual elements styled using CSS** - All visual elements have been styled using CSS, including header and navbar, headings and sections on pages, forms, buttons, and tables
- [x] **Responsive to window resizing using flexbox and/or grid display** - I used flexboxes throughout the page in order to make the page adapt responsively to different screen sizes/resizing. I also included a media query that alters the navbar when the page is too thin
- [x] **Use of a imported font** - I imported the Roboto font and used it throughout the page
- [x] **Use of different types of selectors including element, class, ID, and pseudo selectors** - I used element selectors for things like main, body, and footer. I used class selectors throughout the project in order to create specifically styled sections, lists, buttons, and tables. I used an ID selector for the main welcome message and I used pseudo selectors to edit specific items in tables or to make buttons change their color when hovered over.

## 🚀 React part 1: Routing deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Bundled using Vite** - I installed Vite to my production environment and got everything bundled
- [x] **Components** - I changed my index.html to a dashboard page. Followed the format for Simon to get all my components set up properly. Find and replace was my friend for changing class to className and fixing the formatting of comments. Otherwise, the process was fairly easy. They all get their styling from my global app.css file, so no need for individual css files at this point.
- [x] **Router** - Set up the router as described in the Simon-react-p1 assignment. My site successfully navigates between all the pages and they all display properly

## 🚀 React part 2: Reactivity deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **All functionality implemented or mocked out** - I implemented the main functionality for goals, habits, scheduling, dashboard updates, and mock login. I used localStorage to persist user-specific data, hard-coded weather data to simulate using a third-party API, and setInterval to simulate WebSocket-style friend/accountability updates.
- [x] **Hooks** - I used React useState hook to manage interactive component state and useEffect hook for lifecycle behavior such as saving data to localStorage, loading mock weather data, and running/cleaning up simulated real-time updates.

## 🚀 Service deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Node.js/Express HTTP service** - Created a backend service using Node.js and Express, running on port 4000.
- [x] **Static middleware for frontend** - Used Express static middleware to serve the React frontend files in production.
- [x] **Calls to third party endpoints** - Integrated the Open-Meteo weather API to display current weather information on the dashboard.
- [x] **Backend service endpoints** - Created API endpoints for managing goals, habits, habit completions, schedule events, and user authentication.
- [x] **Frontend calls service endpoints** - Used `fetch()` requests in React to retrieve, create, update, and delete data through the backend.
- [x] **Supports registration, login, logout, and restricted endpoint** - Implemented authentication endpoints using HTTP-only cookies and protected application endpoints with authentication middleware.
- [x] **Uses BCrypt to hash passwords** - Used `bcryptjs` to hash passwords during registration and verify them during login.

## 🚀 DB deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits).
- [x] **Stores data in MongoDB** - I implemented MongoDB Atlas integration to persistently store users, goals, habits, habit completions, and scheduled events. Also verified that data persists when the server restarts and is accessible in both development and production.
- [x] **Stores credentials in MongoDB** - Implemented persistent user authentication using MongoDB to store account credentials, hashed passwords, and authentication tokens. Verified that users can log in across sessions and server restarts.

## 🚀 WebSocket deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Backend listens for WebSocket connection** - Implemented an authenticated WebSocket server that manages active user connections.
- [x] **Frontend makes WebSocket connection** - The frontend establishes a WebSocket connection upon login and maintains it across application pages.
- [x] **Data sent over WebSocket connection** - Goal creation and progress updates are sent to connected users who have added the goal owner as a friend.
- [x] **WebSocket data displayed** - The dashboard displays real-time friend goal notifications, with the five most recent received updates stored in MongoDB.
- [x] **Application is fully functional** - Removed mock friend notifications, implemented the Add Friend interface, and added customizable weather locations. All intended application features are functional.
