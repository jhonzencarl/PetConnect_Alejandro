PETCARE + VETTRACK MERGED PROJECT (XianFire Framework)
=====================================================

1) Extract this ZIP.
2) Open the extracted PetCare_Merged folder in VS Code.
3) Make sure MySQL is running in Laragon.
4) Create the database in phpMyAdmin:
      CREATE DATABASE PetCare;
5) Copy .env.example to .env.
   Default Laragon MySQL settings are DB_USER=root and DB_PASSWORD=blank.
   If your MySQL has a password, update DB_PASSWORD in .env.
6) Open terminal in this folder and run:
      npm install
7) Edit .env and set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD.
   Use a strong password for the admin account.
8) Create the first administrator:
      npm run create:admin
9) Start the XianFire app:
      npm run xian
10) Open:
      http://localhost:3000

LOGIN / ROLES
- Admin: create using npm run create:admin. Admin sees /admin/dashboard and the clinic management sidebar.
- Client: click Register on the login page. Client accounts are always registered with role=client and are redirected to /client/dashboard.
- Admin-only routes are protected. A client cannot open admin pages; an admin cannot open the client portal.

MERGED FEATURES
- VetTrack patient, owner, consultation, diagnosis, treatment, prescription, vaccination, report, and user-management modules.
- PetCare client portal and appointment booking.
- PetCare admin dashboard with clinic totals, patient-type chart, monthly appointment chart, and recent appointments.
- XianFire .xian views and Handlebars rendering.
- No <!DOCTYPE html> declaration is used in the .xian view files.

IMPORTANT
- Database sync creates/updates tables using Sequelize alter mode at startup.
- Back up an existing PetCare database before running this merged project.
- Existing PetCare MongoDB model files were not carried forward; the merged project uses MySQL + Sequelize consistently.
- Pet profile / medical-record client views are currently portal placeholders. Admin-side patient and clinical record modules are included.

PAWSTOCK POS INTEGRATION
- Existing veterinary modules are preserved (patients, owners, consultations, diagnosis logs, treatments, prescriptions, vaccinations, appointments, and client portal).
- Admin keeps inventory administration and the POS. A new Cashier role can access the POS and can view only their own recent transactions and receipts.
- Create a cashier from Admin > User Accounts > Add User, then select Cashier.
- POS supports product/category search, SKU barcode-scanner input (scanner types SKU then Enter), cart quantity controls, stock checks, cash tender/change calculation, non-cash payment reference, transaction-safe stock deduction, and printable receipt pages.
- Product stock is rechecked and locked inside the sale database transaction. Do not manually edit the database while a sale is processing.
- Existing sales rows are preserved; the new cashTendered/changeAmount/referenceNumber/status columns are added by Sequelize sync alter mode. Back up the database first.

DEPLOYMENT SAFETY NOTES
- This is an integrated POS foundation, not a certified fiscal/POS package. Before live store operation, test on a staging copy with your actual MySQL version, barcode scanner, receipt printer, payment terminal, and store workflow.
- Cash drawer shifts/opening float, supplier purchasing/receiving, returns/refunds/void approval workflow, expense tracking, stock movement audit ledger, end-of-day reconciliation, automated backups, and fiscal receipt/tax compliance are not implemented in this iteration and must be added/validated before relying on this as the store's only POS.
- Change SESSION_SECRET and ADMIN_PASSWORD before deployment. Use HTTPS and a production session store; do not use the default in-memory Express session store for a public production deployment.
