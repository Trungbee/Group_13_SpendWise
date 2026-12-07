# SpendWise – Personal Finance Management System

SpendWise is a web-based personal finance management application that helps users track income and expenses, manage monthly budgets, and monitor their financial activities.

## 1. Project Overview

**Technologies used**

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT (JSON Web Token) |
| Password security | bcrypt |
| API requests | Axios |
| Version control | Git and GitHub |

**Main features**

- User registration and login
- Secure password hashing and JWT authentication
- Income and expense transaction management
- Transaction searching, filtering, and sorting
- Monthly budget creation and management
- Budget spending tracking and progress calculation
- Dashboard with financial summaries
- Recent transaction overview
- Monthly financial trends

Additional features, such as financial reports, profile management, and administrative functions, may be developed in future iterations.

## 2. Requirements

Before running the project, make sure the following software is installed:

- **Node.js and npm** – [Download Node.js](https://nodejs.org/)
- **Git** – [Download Git](https://git-scm.com/)
- **MySQL Server** – [Download MySQL](https://dev.mysql.com/downloads/mysql/)
- **MySQL Workbench** (recommended) – [Download MySQL Workbench](https://dev.mysql.com/downloads/workbench/)
- **Visual Studio Code** (recommended) – [Download VS Code](https://code.visualstudio.com/)

Check that Node.js, npm, and Git are installed by running:

```bash
node -v
npm -v
git --version
```

## 3. Clone the GitHub Repository

Open CMD or the VS Code terminal and navigate to the folder where you want to store the project.

Clone the repository:

```bash
git clone https://github.com/hieultgch200617/Group_13_SpendWise.git
```

Navigate into the project:

```bash
cd Group_13_SpendWise
```

Open the project in Visual Studio Code:

```bash
code .
```

The project contains two main directories:

```text
Group_13_SpendWise/
├── client/       # React frontend
├── server/       # Node.js backend
└── README.md
```

## 4. Database Setup

### 4.1 Start MySQL

Start your MySQL Server and open MySQL Workbench.

Connect to your local MySQL instance.

### 4.2 Create the database

Create a database for SpendWise:

```sql
CREATE DATABASE spendwise;
```

Select the database:

```sql
USE spendwise;
```

### 4.3 Create the database tables

Import or execute the project's database SQL script if one is included in the repository.

The database requires the following main tables:

- `users` – stores user accounts, password hashes, roles, and account status.
- `categories` – stores income and expense categories.
- `transactions` – stores users' income and expense records.
- `budgets` – stores monthly spending limits for expense categories.

Make sure the tables and their relationships are created before starting the backend.

**Important:** The `categories` table must contain expense and income categories. The transaction and budget features depend on these records.

If the project does not include a database SQL script, ask the project developer for the current schema and initial category data rather than creating a different schema.

## 5. Backend Setup

### 5.1 Install dependencies

Open a terminal in VS Code and navigate to the server directory:

```bash
cd server
```

Install the backend dependencies:

```bash
npm install
```

### 5.2 Configure environment variables

Create a file named `.env` inside the `server` directory.

Example configuration:

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=spendwise

JWT_SECRET=your_secret_key
```

Replace `your_mysql_password` with the password configured for your local MySQL account.

Replace `your_secret_key` with a long, random secret string.

**Note:** The variable names above must match the configuration used in `server/src/config/db.js` and the authentication implementation. If the existing project uses different names, follow the names in those files.

### 5.3 Start the backend server

From the `server` directory, run:

```bash
npm run dev
```

If the `dev` script is not defined in `server/package.json`, check its `scripts` section and use the available start command instead.

The backend should start on:

```text
http://localhost:5000
```

You can check the root API endpoint in your browser:

```text
http://localhost:5000/
```

The backend must be running before using the frontend.

## 6. Frontend Setup

Open a **second terminal** in VS Code.

Navigate to the client directory from the project root:

```bash
cd client
```

Install the frontend dependencies:

```bash
npm install
```

### 6.1 Configure the frontend environment

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

This tells the frontend where to send API requests.

### 6.2 Start the frontend

Run:

```bash
npm run dev
```

Vite will display a local development URL in the terminal. Open that URL in your browser.

The default Vite address is usually:

```text
http://localhost:5173
```

## 7. Running the Complete Project

To use SpendWise, keep both terminals running.

| Terminal | Directory | Command |
|---|---|---|
| Terminal 1 | `server` | `npm run dev` |
| Terminal 2 | `client` | `npm run dev` |

Open the frontend URL shown by Vite.

You can now register a new account, log in, and start using the application.

## 8. Important Notes for Team Members

### Environment files

The `.env` files contain local configuration and should not be committed to GitHub.

Each team member should create their own environment files:

```text
server/.env
client/.env
```

Do not share or commit database passwords, JWT secrets, or other private credentials.

### Installing dependencies

When pulling new code from GitHub, if dependencies have changed, run:

```bash
npm install
```

Run it inside the directory whose `package.json` was updated (`server` or `client`).

### Pulling the latest code

Before starting work, update your local repository:

```bash
git pull origin main
```

If you are working on a feature branch, make sure you coordinate with your teammate before merging or pulling changes.

### Database

Each developer uses their own local MySQL database. The database structure and initial category data must match the project's expected schema.

## 9. Troubleshooting

| Problem | Possible solution |
|---|---|
| `npm` is not recognized | Install Node.js and reopen the terminal. |
| `git` is not recognized | Install Git and reopen the terminal. |
| Backend cannot connect to MySQL | Check that MySQL Server is running and verify the database credentials in `server/.env`. |
| Database does not exist | Create the `spendwise` database and import the required schema. |
| Frontend cannot connect to backend | Make sure the backend is running and check `VITE_API_URL` in `client/.env`. |
| Login or registration fails | Check the backend terminal for errors and verify the database connection. |
| Missing dependencies | Run `npm install` in the relevant directory. |
| Port already in use | Stop the other process using the port or configure another available port consistently. |
| Invalid or expired JWT | Log in again to obtain a new authentication token. |

## 10. GitHub Repository

**Repository:**  
https://github.com/hieultgch200617/Group_13_SpendWise

**Project:** SpendWise – Personal Finance Management System

This project is developed collaboratively. Team members should use Git branches and commit their changes regularly to keep the codebase organized and avoid conflicts.

---

**End of README**