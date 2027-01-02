# Insurance Policy Management System

An end-to-end Insurance Claims Management System built using **Java, Spring Boot, MySQL, HTML, CSS, JavaScript**. The application manages policy types, policies, customers, and claims.

## Live Demo

[Open the deployed application](https://insurance-management-system-n1uh.netlify.app/)

## Key Features

### 1. Role-Based Management
- **Admin:** Manage customers, policies, policy types, and claims.
- **Customer:** Register, manage profile, view policies, and submit claims.

### 2. Insurance Policy Management
- Manage different insurance policy types.
- Calculate insurance premiums based on sum assured, policy type, customer age, and policy duration.
- Create and manage insurance policies.
- Track policy details and status.

### 3. Claims Management
- Submit insurance claims with a description and up to five JPG, PNG, or PDF supporting documents.
- View and manage claim requests.
- Approve claims with an approved amount; a reason is required when the approved amount is lower than requested.
- Reject claims with a required reason.
- Track claim status, approved amounts, reasons, and status history.


## Try the demo (no account, no server)

Open the login page and choose **Demo as customer** or **Demo as staff**. You can also link straight to it with `frontend/pages/login.html?demo=customer` or `frontend/pages/login.html?demo=admin`.

Demo mode uses made-up data stored in your browser (`frontend/js/demo.js`) and never calls the server. The home page price calculator still needs the backend.

## Screenshots

![Home page](frontend/screenshots/home.png)

![Premium calculator](frontend/screenshots/calculator.png)

![Login](frontend/screenshots/login.png)

## Premium calculator

The home page calculator calls `GET /api/public/quote`. Nothing is saved on the server.

- One year of base premium = (cover / 1000) x base rate x age factor x risk factor
- Add-ons: accident cover +8%, critical illness +20%, return of premium +60%
- Paying yearly is 5% cheaper than paying monthly
- Return of premium is offered on plans with "Life" or "Term" in the name, for terms of 10 years or more. It returns what was paid for base cover and that option.

Rates and percentages are sample values for demonstration. They live in `QuoteCalculator.java`.

To run the front end, serve the `frontend` folder:

```bash
cd frontend
python3 -m http.server 5500
```

Then open `http://localhost:5500`. Plans come from the Policy Types page in the admin area.

## Technology Stack

| Component | Technologies |
|---|---|
| Backend | Java 21, Spring Boot 3.3.5 |
| Security | Spring Security, JWT |
| Database | MySQL, Spring Data JPA, Hibernate |
| Frontend | HTML5, CSS3, JavaScript |
| Build Tool | Maven |
| API Documentation | Swagger UI |
| Testing | JUnit 5, Mockito, AssertJ, H2 |

## Application Setup

### Prerequisites

Install the following:

- Java JDK 21
- Maven
- MySQL Server
- Python 3 (only to serve the front end)
- Git
- VS Code or IntelliJ IDEA

### 1. Clone the Repository

```bash
git clone https://github.com/kiranshinde24/insurance-management-system.git
cd insurance-management-system
```

### 2. Configure the MySQL Database

Create the database:

```sql
CREATE DATABASE InsuranceDB;
```

Configure your database connection using environment variables:

```text
DB_URL=jdbc:mysql://localhost:3306/InsuranceDB?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_long_random_secret
```

That is all the database setup a new installation needs: in the default `dev` profile, Hibernate creates the tables on first start. After logging in as admin, add a few plans under **Policy Types**.

`insurance-backend/src/main/resources/db-migration.sql` is only for upgrading a database from an earlier version of this project.

The API accepts browser requests from `http://localhost:5500` and `http://127.0.0.1:5500`. To serve the front end elsewhere, set `CORS_ALLOWED_ORIGINS` (comma-separated).

Claim documents are stored under `insurance-backend/uploads/claims/` and are ignored by Git. Uploads are limited to
five JPG, PNG, or PDF files, with a maximum of 10 MB per file. Never commit passwords, JWT secrets, uploaded
documents, or customer data.

### 3. Run the Spring Boot Backend

Open a terminal:

```bash
cd insurance-backend
mvn clean install
mvn spring-boot:run
```

Backend runs at:

`http://localhost:8080`


## API Documentation

Swagger UI is available after starting the backend:

`http://localhost:8080/swagger-ui.html`

OpenAPI specification:

`http://localhost:8080/v3/api-docs`


## Testing

The Spring Boot backend includes unit and integration tests using JUnit 5, Mockito, AssertJ, and H2.

Run tests from the backend directory:

```bash
mvn test
```


## Security Notes

- Authentication uses JWT-based security.
- Passwords are handled using secure password hashing.
- Protected APIs require authentication.
- CORS is limited to the configured front-end origins.
- Text typed by users is escaped before it is shown.
- Configure database, JWT, CORS, and admin credentials through environment variables.
- Do not commit production credentials, secrets, or personal customer data.

## Future Improvements

- Expand automated testing.
- Add deployment using Docker.
- Introduce CI/CD automation.
- Improve monitoring and claim reporting.

## Author

**Kiran Shinde**

- GitHub: [@kiranshinde24](https://github.com/kiranshinde24)
- LinkedIn: [Kiran Shinde](https://www.linkedin.com/in/kiran-shinde24/)

---

*Built as an end-to-end project combining backend development, database management, frontend development and application security.*

## Admin login
Set the `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables before starting the backend.
