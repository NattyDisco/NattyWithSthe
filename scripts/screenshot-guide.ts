import puppeteer, { Browser, Page } from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'user-guide-screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

const BASE_URL = 'http://localhost:8080';

const MOCK_SUPABASE_USER = {
  id: 'mock-admin-id',
  email: 'admin@demo.com',
  user_metadata: { full_name: 'Admin User' },
  app_metadata: { provider: 'email', role: 'authenticated' },
};

const MOCK_USER_ROLE = {
  user_id: 'mock-admin-id',
  company_id: 'demo-company',
  role: 'super_admin',
};

const MOCK_EMPLOYEE = {
  id: 'emp-1',
  employee_id: 'EMP001',
  first_name: 'John',
  last_name: 'Doe',
  email: 'john.doe@company.com',
  phone: '+1234567890',
  position: 'Software Engineer',
  department: 'Engineering',
  company_id: 'demo-company',
};

async function takeScreenshot(page: Page, route: string, filename: string, title: string) {
  try {
    const url = `${BASE_URL}${route}`;
    console.log(`Taking screenshot: ${title} (${route})`);

    const isEmployeeRoute = route.startsWith('/employee');

    // Intercept Supabase auth calls to return mock session
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const reqUrl = req.url();
      // Intercept getSession call
      if (reqUrl.includes('/auth/v1/getuser')) {
        req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: MOCK_SUPABASE_USER.id,
            ...MOCK_SUPABASE_USER,
          }),
        });
        return;
      }
      // Intercept user_roles query for admin routes
      if (reqUrl.includes('user_roles') && !isEmployeeRoute) {
        req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([MOCK_USER_ROLE]),
        });
        return;
      }
      // Intercept employees table query for employee routes
      if (reqUrl.includes('employees') && isEmployeeRoute) {
        req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([MOCK_EMPLOYEE]),
        });
        return;
      }
      // Mock all Supabase data fetches to return empty arrays (avoid 401)
      if (reqUrl.includes('/rest/v1/') && route !== '/auth') {
        req.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
        return;
      }
      req.continue();
    });

    // Set up session storage before navigation
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => {
      if (window.location.pathname.startsWith('/employee')) {
        sessionStorage.setItem('employee_session', JSON.stringify({
          employeeId: 'EMP001',
          employeeName: 'John Doe',
          companyId: 'demo-company',
        }));
      }
    });

    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, filename),
      fullPage: true,
      displayOnNewline: true,
    });
    console.log(`  Saved: ${filename}`);
    return true;
  } catch (err) {
    console.error(`  Error taking screenshot for ${route}:`, err);
    return false;
  }
}

async function main() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security', '--window-size=1440,900'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const screenshots: { filename: string; title: string; route: string }[] = [
    { filename: '01-auth.png', title: 'Login Page', route: '/auth' },
    { filename: '02-dashboard.png', title: 'Admin Dashboard', route: '/' },
    { filename: '03-employees.png', title: 'Employee Management', route: '/employees' },
    { filename: '04-attendance.png', title: 'Attendance Management', route: '/attendance' },
    { filename: '05-leave-requests.png', title: 'Leave Management', route: '/leave-requests' },
    { filename: '06-tasks.png', title: 'Task Management', route: '/tasks' },
    { filename: '07-payroll.png', title: 'Payroll Management', route: '/payroll' },
    { filename: '08-documents.png', title: 'Document Management', route: '/documents' },
    { filename: '09-workflows.png', title: 'Workflow Automation', route: '/workflows' },
    { filename: '10-announcements.png', title: 'Announcements', route: '/announcements' },
    { filename: '11-reports.png', title: 'Reports & Analytics', route: '/reports' },
    { filename: '12-pos.png', title: 'POS System', route: '/pos' },
    { filename: '13-settings.png', title: 'Settings', route: '/settings' },
    { filename: '14-leave-types.png', title: 'Leave Types', route: '/leave-types' },
    { filename: '15-leave-policies.png', title: 'Leave Policies', route: '/leave-policies' },
    { filename: '16-leave-balances.png', title: 'Leave Balances', route: '/leave-balances' },
    { filename: '17-leave-settings.png', title: 'Leave Settings', route: '/leave-settings' },
    { filename: '18-public-holidays.png', title: 'Public Holidays', route: '/public-holidays' },
    { filename: '19-leave-dashboard.png', title: 'HR Leave Dashboard', route: '/hr/leave-dashboard' },
    { filename: '20-leave-reports.png', title: 'Leave Reports', route: '/hr/leave-reports' },
    { filename: '21-leave-approvals.png', title: 'Leave Approvals', route: '/leave-approvals' },
    { filename: '22-team-calendar.png', title: 'Team Calendar', route: '/team-calendar' },
    { filename: '23-employee-dashboard.png', title: 'Employee Dashboard', route: '/employee/dashboard' },
    { filename: '24-employee-attendance.png', title: 'Employee Attendance', route: '/employee/attendance' },
    { filename: '25-employee-leave.png', title: 'Employee Leave Dashboard', route: '/employee/leave' },
    { filename: '26-employee-leave-apply.png', title: 'Apply for Leave', route: '/employee/leave/apply' },
    { filename: '27-employee-notifications.png', title: 'Employee Notifications', route: '/employee/notifications' },
    { filename: '28-employee-profile.png', title: 'Employee Profile', route: '/employee/profile' },
  ];

  for (const shot of screenshots) {
    try {
      await takeScreenshot(page, shot.route, shot.filename, shot.title);
    } catch (e) {
      console.error(`Failed: ${shot.title}`, e);
    }
    await new Promise(r => setTimeout(r, 500));
    // Reload page fresh for next screenshot to avoid state carryover
    try { await page.goto('about:blank', { timeout: 5000 }); } catch {}
  }

  await browser.close();
  console.log('\nAll screenshots captured!');
  console.log(`Total: ${screenshots.length} screenshots in ${SCREENSHOTS_DIR}`);
}

main().catch(console.error);
