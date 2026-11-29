PAWSTOCK + VETTRACK + PETCARE MERGED PROJECT

This folder is the combined application created inside the third uploaded project
(PawStockSupply), as requested.

Integrated application modules:
- VetTrack: owners, patients, consultations, diagnosis logs, treatments,
  prescriptions, vaccinations, reports, and user management.
- PetCare: client portal, appointment requests, administrator approval,
  scheduling checks, and clinic dashboard.
- PawStock: product inventory, sales/POS, receipts, and clinic/admin integration.

SETUP
1. Open this folder in VS Code.
2. Run: npm install
3. Configure .env using .env.example and your Laragon MySQL credentials.
4. Back up your existing database before first startup.
5. Run: npm run xian
6. Open http://localhost:3000

IMPORTANT INTEGRATION NOTE
The third upload contains a newer PawStock inventory implementation with an
inventory movement ledger and additional POS safeguards. Its original source
files are retained in PawStockSupply_Advanced_Inventory_Source so that no
third-project work is lost. Those files are NOT silently overlaid onto the
integrated app because their model names, database schema, authentication,
and route structure differ from the PetCare/VetTrack integration. They require
a schema-aware integration and testing before they can safely replace the
currently integrated PawStock inventory/POS controllers.

The merged app is a source-level integration; verify it with your own MySQL
database and test each role/workflow before production use.
