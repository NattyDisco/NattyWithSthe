import { jsPDF } from 'jspdf';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'user-guide-screenshots');
const OUTPUT_FILE = path.join(__dirname, '..', 'Employee_BizHub_UserGuide.pdf');

const SECTIONS = [
  {
    title: "1. Authentication & Access",
    content: [
      { text: "Employee BizHub uses secure Supabase authentication to protect your data. To access the system:\n\n1. Navigate to the login page\n2. Enter your registered email and password\n3. Click Sign In\n4. If you haven't registered your company yet, click Register Company to create a new organization\n\nThe platform supports password reset functionality for account recovery.", img: "01-auth.png" }
    ]
  },
  {
    title: "2. Admin Dashboard",
    content: [
      { text: "The Admin Dashboard provides a real-time overview of your organization. Key metrics displayed include:\n\n- Total Employees: Shows the count of all registered employees\n- Present Today: Tracks attendance for the current day\n- Pending Leaves: Displays leave requests awaiting approval\n- Monthly Payroll: Shows total payroll costs formatted in your selected currency\n\nQuick action buttons allow instant navigation to the Employees page, Attendance module, and more. The dashboard uses a gradient header with your company branding.", img: "02-dashboard.png" }
    ]
  },
  {
    title: "3. Employee Management",
    content: [
      { text: "The Employees module allows administrators to fully manage the employee database:\n\n- Add New Employees: Click the Add Employee button to open the form dialog. Fill in personal details, department, position, contact information, salary, employee ID, and joining date.\n- Edit Employees: Use the pencil icon on any employee row to open the edit dialog with pre-filled data.\n- Delete Employees: Use the trash icon to remove an employee (with confirmation)\n- Search & Filter: Filter employees by name, department, or position\n- Photo Upload: Add or update employee profile photos\n- Branch Assignment: Assign employees to specific company branches\n\nEmployee data syncs directly with Supabase and updates in real time.", img: "03-employees.png" }
    ]
  },
  {
    title: "4. Attendance Management",
    content: [
      { text: "The Attendance module provides comprehensive attendance tracking through four tabs:\n\n- Overview Tab: Visual charts showing attendance trends, present vs. absent ratios, late arrivals, and early departures\n- Check-In/Out Tab: Real-time clock-in and clock-out functionality with GPS location capture and notes\n- Calendar Tab: Interactive calendar where managers can view and manually adjust daily attendance statuses (Present, Absent, Sick, Leave, Half Day, Holiday)\n- Reports Tab: Generate detailed attendance reports per employee or company-wide with export options\n\nStatus color coding: Green (Present), Red (Absent), Orange (Sick), Yellow (Leave), Purple (Half Day), Blue (Holiday).\n\nThe calendar allows marking attendance by clicking on any date cell and cycling through status options. A Mark All feature lets you quickly set the same status for an entire month.", img: "04-attendance.png" }
    ]
  },
  {
    title: "5. Leave Management",
    content: [
      { text: "The Leave Management system is a comprehensive module with multiple sub-sections:\n\n5.1 Leave Requests: View all leave requests with status (Pending, Approved, Rejected). Color-coded cards showing employee name, leave type, dates, and days count. Search and filter by employee, status, or date range.\n\n5.2 Leave Types: Define custom leave types (Annual, Sick, Maternity, Paternity, etc.) with display order and active/inactive status.\n\n5.3 Leave Policies: Configure leave policies with templates for different employment types, entitled days, accrual rules, and eligibility criteria.\n\n5.4 Leave Balances: Track individual employee leave balances per type - entitled, used, pending, and remaining days with color-coded alerts.\n\n5.5 Leave Settings: Configure general leave settings including weekend days, working hours, overtime rules, carry-forward limits, notice periods, and grace periods.\n\n5.6 Public Holidays: Manage company-wide public holidays with dates, names, types, countries, and regions. Includes bulk import for Lesotho 2026 holidays.\n\nAll leave data syncs with the company database and supports multi-language and regional holidays.", img: "05-leave-requests.png" }
    ]
  },
  {
    title: "6. Task Management",
    content: [
      { text: "The Task Management module helps teams plan and track work:\n\n- Task Board: Kanban-style board with tasks organized by status (To Do, In Progress, Review, Done)\n- Task Cards: Each card shows title, description, assignee, due date, priority, and tags\n- Task Creation: Add tasks with title, description, assignee, due date, priority (Low, Medium, High, Critical), and tags\n- Filtering & Search: Filter tasks by assignee, priority, or tags\n- Progress Tracking: Real-time progress bars and count of tasks in each column\n\nThe module provides an intuitive drag-and-drop interface for managing task workflows.", img: "06-tasks.png" }
    ]
  },
  {
    title: "7. Payroll Management",
    content: [
      { text: "The Payroll module handles salary calculations and management for all employees:\n\n- Monthly View: Select any month and year to view payroll data\n- Payroll Table: Detailed table showing each employee gross salary, deductions (tax, insurance, other), bonuses, commissions, and net pay\n- Manual Entry: Add new payroll entries using the New Payroll Entry dialog, which includes smart employee search with salary auto-fill\n- Totals: Automatic calculation of total gross, total deductions, total bonuses/commissions, and net pay\n- Currency Formatting: All amounts display in the company selected currency\n\nThe payroll table supports editing individual salary components and adding new employees not yet in payroll.", img: "07-payroll.png" }
    ]
  },
  {
    title: "8. Document Management",
    content: [
      { text: "The Documents module provides secure storage and management for company documents:\n\n- Document Categories: Documents organized by category (Contracts, Handbooks, Policies, Templates)\n- Document Upload: Upload files with title, description, category, and access permissions\n- Access Control: Set documents as public or private (admin-only access)\n- Version Tracking: See upload dates and file details\n- Download & Preview: Direct download links for all documents\n\nAdmins can manage document visibility and share resources with specific teams or all employees.", img: "08-documents.png" }
    ]
  },
  {
    title: "9. Workflow Automation",
    content: [
      { text: "The Workflow module automates business processes with visual workflow design:\n\n- Workflow Dashboard: Overview showing total workflows, active automations, triggers, and recent executions\n- Visual Builder: Drag-and-drop interface to create workflows with triggers, conditions, and actions\n- Pre-built Triggers: Leave request submitted, leave approved/rejected, new employee added, attendance marked\n- Pre-built Actions: Send email notification, update database field, create task, send Slack message\n- Activation Toggle: Turn workflows on/off with a single switch\n- Execution Tracking: View logs of workflow executions and their outcomes\n\nThe workflow system helps automate repetitive tasks and ensures consistent business processes.", img: "09-workflows.png" }
    ]
  },
  {
    title: "10. Announcements",
    content: [
      { text: "The Announcements module enables company-wide communication:\n\n- Create Announcements: Add new announcements with title, content, priority level (Low, Medium, High), and target audience (All Employees, Specific Department)\n- Priority Levels: High-priority announcements are highlighted with warning styling\n- Archiving: Archive old announcements to keep the feed current\n- Expiration: Set expiration dates for time-sensitive announcements\n- Rich Content: Support for formatted text and media in announcement content\n\nEmployees see announcements in their notification center as well.", img: "10-announcements.png" }
    ]
  },
  {
    title: "11. Reports & Analytics",
    content: [
      { text: "The Reports module provides comprehensive analytics and reporting:\n\nReport Categories:\n- Attendance Reports: Detailed attendance statistics and trends\n- Employee Reports: Employee demographics and organizational structure\n- Leave Reports: Leave utilization and approval analytics\n- Task Reports: Task completion and performance metrics\n- Payroll Reports: Salary and compensation analysis\n- POS Reports: Sales and product performance\n- Document Reports: Document usage and storage statistics\n\nReport Features: Each report includes summary cards with key metrics, detailed tables, and export capability. Filter reports by date range, department, employee, or status. Visual charts include bar charts, trend lines, and comparison graphics.\n\nReports help administrators make data-driven decisions about workforce management.", img: "11-reports.png" }
    ]
  },
  {
    title: "12. POS System",
    content: [
      { text: "The Point of Sale (POS) module handles retail operations:\n\n- Sales Interface: Product browser with categories, search, and cart management\n- Checkout Process: Calculate totals, apply discounts, add tax, and process payments\n- Payment Methods: Support for cash, card, and mobile payments\n- Customer Management: Customer database with VIP points tracking and loyalty rewards\n- Receipts: Customer and kitchen receipts with itemized details\n- Daily Summary: End-of-day sales summary with subtotal, discounts, tax, and total revenue\n- Stock Management: Track inventory levels, low stock alerts, and out-of-stock items\n- Stock Counting: Perform physical inventory counts and generate variance reports\n\nThe POS system is fully integrated with the employee directory and payroll.", img: "12-pos.png" }
    ]
  },
  {
    title: "13. Settings",
    content: [
      { text: "The Settings module allows administrators to configure the entire system:\n\nSystem Settings:\n- Company information (name, logo, currency, timezone, locale)\n- Working hours and weekend configuration\n- Overtime policies and rounding rules\n- Date and number formatting preferences\n\nFeature Toggles:\n- Enable/disable POS, payroll, announcements, documents\n- Control which modules are visible to employees\n\nTheme Customization:\n- Light/dark mode toggle\n- Accent color selection\n- Custom CSS variables\n\nData Management:\n- Export all company data\n- Import employee data\n- Database backup and restore\n\nChanges take effect immediately across the entire application.", img: "13-settings.png" }
    ]
  },
  {
    title: "14. HR Leave Dashboard",
    content: [
      { text: "The HR Leave Dashboard provides management-level leave analytics:\n\n- Key Metrics: Total requests, pending requests, approved requests, and total approved days\n- Trend Analysis: Visual charts showing leave request trends over time\n- Department Breakdown: Leave statistics grouped by department\n- Approval Pipeline: Clear view of the approval workflow status\n\nThis dashboard helps HR and management monitor leave patterns and identify potential staffing issues.", img: "19-leave-dashboard.png" }
    ]
  },
  {
    title: "15. Leave Approvals (Manager)",
    content: [
      { text: "The Leave Approvals module is designed for managers and supervisors:\n\n- Pending Requests: List of all pending leave requests with employee details, dates, type, and reason\n- Quick Actions: Approve or reject with one click, or click to view full details and add comments\n- Pending Count: Prominent counter showing number of requests awaiting your review\n- Filtering: Filter by employee, date range, or leave type\n\nManagers can also leave comments when approving or rejecting requests to provide clear feedback to employees.", img: "21-leave-approvals.png" }
    ]
  },
  {
    title: "16. Team Calendar",
    content: [
      { text: "The Team Calendar provides a comprehensive view of team schedules:\n\n- Monthly View: Full month calendar with color-coded event indicators\n- Event Types:\n  - Holidays (red indicators with H marker)\n  - Leave days (colored dots with employee initials)\n  - Attendance records (status color coded)\n  - Birthdays (cake emoji)\n\n- Employee Filtering: Toggle visibility of specific employees\n- Event Details: Hover or click any event for full details\n- Navigation: Navigate between months or jump to today\n\nThe calendar helps teams coordinate schedules and avoid conflicts.", img: "22-team-calendar.png" }
    ]
  },
  {
    title: "17. Employee Portal",
    content: [
      { text: "The Employee Portal is a dedicated interface for employees to view their own information and perform self-service tasks. Access the portal at /employee/* routes.\n\nThe employee portal uses a dedicated sidebar navigation optimized for personal tasks: Dashboard, My Attendance, My Leave, My Documents, My Profile, and Notifications.", img: "23-employee-dashboard.png" }
    ]
  },
  {
    title: "  17.1 Employee Dashboard",
    content: [
      { text: "The Employee Dashboard provides a personal overview with key metrics:\n\n- Attendance Stats: Days present, absent, sick, on leave, and holidays for the current month\n- Leave Balance: Remaining leave days with visual progress indicators\n- Working Hours: Total hours worked and overtime hours\n- Attendance Rate: Percentage attendance rate with trend indicator\n- Upcoming Leave: Shows pending and upcoming leave requests\n- Announcements: Latest company announcements visible to the employee\n\nThe dashboard uses gradient headers and animated stat cards for an engaging experience.", img: "23-employee-dashboard.png" }
    ]
  },
  {
    title: "  17.2 Employee Attendance",
    content: [
      { text: "The Employee Attendance page shows the individual attendance calendar:\n\n- Monthly Calendar: Color-coded day cells showing attendance status for each day\n- Status Indicators: Green (Present), Red (Absent), Orange (Sick), Yellow (Leave), Blue (Holiday)\n- Day Details: Click any day to see details: check-in/out times, hours worked, status, and notes\n- Monthly Summary: Quick stats at the bottom showing total present, absent, leave, and holiday days\n- Half-Day Support: Half-day statuses clearly marked on the calendar\n\nThe calendar is read-only for employees - only admins can modify attendance from the main Attendance module.", img: "24-employee-attendance.png" }
    ]
  },
  {
    title: "  17.3 Employee Leave System",
    content: [
      { text: "The Employee Leave System has three components:\n\nMy Leave Dashboard: Overview of leave balance by type (Annual, Sick, Maternity, etc.). Visual progress bars showing entitlement vs. used. Pending and upcoming leave requests. Leave history summary.\n\nApply for Leave: Form with leave type, start/end dates, half-day options. Real-time leave balance display. Reason/description field. Document upload capability. Working days calculator showing net working days.\n\nLeave History: List of all past and upcoming leave requests. Filter by status, type, or date range. Detailed view of each request with approval timeline. Document attachments visible for download.\n\nLeave Details: Click any leave request to see full details including approver comments and approval timeline.", img: "25-employee-leave.png" }
    ]
  },
  {
    title: "  17.4 Employee Documents",
    content: [
      { text: "Employee Documents provides secure access to company documents:\n\n- Personal Documents: Your uploaded documents visible in a personal view\n- Shared Documents: Company-wide documents shared with all employees\n- Document Categories: Filter by Contracts, Handbooks, Policies, or Templates\n- Download: Direct download links for all accessible documents\n- Access Status: See which documents are available to you", img: "08-documents.png" }
    ]
  },
  {
    title: "  17.5 Employee Profile",
    content: [
      { text: "The Employee Profile page displays and manages personal information:\n\n- Profile Summary: Employee avatar, name, position, department, and contact details\n- Personal Info: Full name, email, phone, address\n- Employment Info: Employee ID, hire date, salary, branch\n- Leave Balance Quick View: Summary of remaining leave days\n- Edit Mode: Update personal information (where permitted)", img: "28-employee-profile.png" }
    ]
  },
  {
    title: "  17.6 Employee Notifications",
    content: [
      { text: "The Notifications page keeps employees informed:\n\n- Notification Feed: Combined feed of system notifications, announcements, and leave updates\n- Categories: Filter by All, HR Announcement, Company Notice, Leave Update, Policy Update, System\n- Status Indicators: Unread notifications marked with a blue dot\n- Icons: Color-coded icons for each notification type (Leave Submitted, Leave Approved, Policy Updated, etc.)\n- Real-time Updates: Notifications update as events occur\n- Unread Counter: Top bar shows unread notifications count\n- Mark All Read: One-click to mark all notifications as read\n- Navigation: Clicking a notification may navigate to related pages (e.g., leave request details)\n\nNotifications are automatically generated by system events (leave submissions, approvals, policy changes).", img: "27-employee-notifications.png" }
    ]
  }
];

function createGuide(): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  function takeScreenshot(filename: string): string | null {
    const filepath = path.join(SCREENSHOTS_DIR, filename);
    if (fs.existsSync(filepath)) return filepath;
    return null;
  }

  function addImage(imgPath: string | null, yPos: number): number {
    if (!imgPath) return yPos;
    try {
      const imgData = fs.readFileSync(imgPath).toString("base64");
      const ext = path.extname(imgPath).substring(1);
      const format = ext === "jpg" ? "JPEG" : "PNG";
      const imgProps = doc.getImageProperties(imgData);
      const imgWidth = Math.min(imgProps.width, contentWidth);
      const aspect = imgProps.height / imgProps.width;
      const imgHeight = imgWidth * aspect;
      const maxHeight = 450;
      const finalHeight = Math.min(imgHeight, maxHeight);
      const finalWidth = finalHeight / aspect;
      doc.addImage(imgData, format, margin, yPos, finalWidth, finalHeight);
      return yPos + finalHeight + 20;
    } catch (e) {
      console.error("Error adding image:", e);
      return yPos;
    }
  }

  let y = margin;

  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text("A Comprehensive Guide for End Users", margin, y);
  y += 20;

  doc.setFontSize(36);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 138);
  doc.text("Employee BizHub", margin, y);
  y += 15;

  doc.setFontSize(14);
  doc.setTextColor(120, 120, 120);
  doc.text("Complete User Guide", margin, y);
  y += 30;

  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(2);
  doc.line(margin, y, margin + 120, y);
  y += 30;

  doc.setFontSize(12);
  doc.setTextColor(80, 80, 80);
  doc.text("Welcome to Employee BizHub - the all-in-one platform for employee management, attendance tracking, leave administration, payroll, and more.", margin, y);
  y += 20;
  doc.text("This guide will walk you through every module of the application with clear descriptions and screenshots.", margin, y);
  y += 40;

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 138);
  doc.text("Table of Contents", margin, y);
  y += 20;

  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  const toc = [
    "1. Authentication & Access",
    "2. Admin Dashboard",
    "3. Employee Management",
    "4. Attendance Management",
    "5. Leave Management",
    "6. Task Management",
    "7. Payroll Management",
    "8. Document Management",
    "9. Workflow Automation",
    "10. Announcements",
    "11. Reports & Analytics",
    "12. POS System",
    "13. Settings",
    "14. HR Leave Dashboard",
    "15. Leave Approvals (Manager)",
    "16. Team Calendar",
    "17. Employee Portal",
    "   17.1 Employee Dashboard",
    "   17.2 Employee Attendance",
    "   17.3 Employee Leave System",
    "   17.4 Employee Documents",
    "   17.5 Employee Profile",
    "   17.6 Employee Notifications",
  ];

  toc.forEach((item) => {
    doc.text(item, margin + 10, y);
    y += 15;
    if (y > 750) {
      doc.addPage();
      y = margin;
    }
  });

  y += 20;

  for (const section of SECTIONS) {
    if (y > 700) {
      doc.addPage();
      y = margin;
    }

    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text(section.title, margin, y);
    y += 25;

    for (const content of section.content) {
      if (y > 680) {
        doc.addPage();
        y = margin;
      }

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      const lines = doc.splitTextToSize(content.text, contentWidth);
      doc.text(lines, margin, y);
      y += lines.length * 14 + 15;

      if (content.img && y < 620) {
        const imgPath = takeScreenshot(content.img);
        y = addImage(imgPath, y);
      }
    }

    y += 15;
  }

  doc.addPage();
  let footY = margin;

  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 138);
  doc.text("Thank You!", margin, footY);
  footY += 25;

  doc.setFontSize(12);
  doc.setTextColor(80, 80, 80);
  doc.text("For questions or support, contact your system administrator.", margin, footY);
  footY += 30;

  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(margin, footY, margin + 100, footY);
  footY += 15;

  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text("Employee BizHub 2026 | All rights reserved.", margin, footY);

  doc.save(OUTPUT_FILE);
  console.log("User guide PDF created successfully at: " + OUTPUT_FILE);
}

createGuide();
