# Insurance Policy Management System

An end-to-end Insurance Policy Management System built using **Java, Spring Boot, MySQL, HTML, CSS, JavaScript**. The application manages insurance policies, customers, agents, payments, and claims.

## Key Features

### 1. Role-Based Management
- **Admin:** Manage customers, agents, policies, policy types, payments, and claims.
- **Agent:** Manage assigned customers, create policies, track commissions, and view policy-related claims.
- **Customer:** Register, manage profile, view policies, make payments, and submit claims.

### 2. Insurance Policy Management
- Manage different insurance policy types.
- Calculate insurance premiums based on sum assured, policy type, customer age, and policy duration.
- Create and manage insurance policies.
- Track policy details and status.

### 3. Claims Management
- Submit insurance claims with supporting attachments.
- View and manage claim requests.
- Approve or reject claims.
- Track claim status and approved amounts.


## Application Screenshots

### Authentication
| Login | Registration |
|---|---|
| ![Login](screenshots/login.PNG) | ![Registration](screenshots/register.PNG) |

### Admin Dashboard
![Admin Dashboard](screenshots/Admin_Dashboard.PNG)

![Admin Dashboard Overview](screenshots/admin_dashboard_1.PNG)

| Customer Details | Claim Requests |
|---|---|
| ![Customer Details](screenshots/Admin_customer_details_page.PNG) | ![Claim Requests](screenshots/admin_claim_requested_page.PNG) |


![Payments History](screenshots/admin_payments_history_page.PNG)

### Agent Dashboard
![Agent Dashboard](screenshots/Agent_Dashboard.PNG)

| Agent Customers | Agent Commission |
|---|---|
| ![Agent Customers](screenshots/Agent_Customer_page.PNG) | ![Agent Commission](screenshots/Agent_Commision_page.PNG) |

### Customer Dashboard
![Customer Dashboard](screenshots/Customer_Dashboard.PNG)

| Available Policies | Policy Details |
|---|---|
| ![Customer Policies](screenshots/Customer_policies_pages.PNG) | ![Policy Details](screenshots/Cusotmer_policy_Details.PNG) |

| Payment History | Claim Request |
|---|---|
| ![Customer Payment](screenshots/Csutomer_paymetn_page.PNG) | ![Claim Request](screenshots/Customer_claim_requesting_page.PNG) |

![Claim Request Status](screenshots/Cusoomer_claim_request_status.PNG)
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

## Project Architecture


## Application Setup

### Prerequisites

Install the following:

- Java JDK 21
- Maven
- MySQL Server
- Python 3.10+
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

Set up the required initial database tables using your database schema. Then run the migration script:

```text
insurance-backend/src/main/resources/db-migration.sql
```

Configure email credentials through environment variables if email functionality is required. Never commit passwords, app passwords, or JWT secrets.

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


`http://localhost:8000/docs`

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
- Configure database, JWT, and email credentials through environment variables.
- Do not commit production credentials, secrets, or personal customer data.

## Future Improvements

- Expand automated testing and model evaluation.
- Add deployment using Docker.
- Introduce CI/CD automation.
- Improve monitoring and reporting for claim risk analysis.

## Author

**Kiran Shinde**

- GitHub: [@kiranshinde24](https://github.com/kiranshinde24)
- LinkedIn: [Kiran Shinde](https://www.linkedin.com/in/kiran-shinde24/)

---

*Built as an end-to-end project combining backend development, database management, frontend development, application security, and machine learning.*

## Admin login
Set the `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables before starting the backend.
