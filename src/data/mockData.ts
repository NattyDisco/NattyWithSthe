export interface Employee {
  id: string;
  name: string;
  department: string;
  position: string;
  email: string;
  phone: string;
  joinDate: string;
  salary: number;
}

export const initialEmployees: Employee[] = [
  { id: '1', name: 'Ahmed Al-Rashid', department: 'Engineering', position: 'Senior Developer', email: 'ahmed@company.com', phone: '+971 50 123 4567', joinDate: '2022-03-15', salary: 12000 },
  { id: '2', name: 'Sara Johnson', department: 'Marketing', position: 'Marketing Manager', email: 'sara@company.com', phone: '+971 55 234 5678', joinDate: '2021-07-01', salary: 10000 },
  { id: '3', name: 'Mohammed Ali', department: 'Sales', position: 'Sales Executive', email: 'mohammed@company.com', phone: '+971 52 345 6789', joinDate: '2023-01-10', salary: 8000 },
  { id: '4', name: 'Fatima Hassan', department: 'HR', position: 'HR Coordinator', email: 'fatima@company.com', phone: '+971 56 456 7890', joinDate: '2022-09-20', salary: 9000 },
  { id: '5', name: 'John Smith', department: 'Finance', position: 'Accountant', email: 'john@company.com', phone: '+971 54 567 8901', joinDate: '2023-06-15', salary: 9500 },
];

export type AttendanceStatus = 'P' | 'A' | 'S' | 'L' | 'H';

export const statusConfig: Record<AttendanceStatus, { label: string; color: string; bg: string }> = {
  P: { label: 'Present', color: 'text-success', bg: 'bg-success/15' },
  A: { label: 'Absent', color: 'text-destructive', bg: 'bg-destructive/15' },
  S: { label: 'Sick', color: 'text-warning', bg: 'bg-warning/15' },
  L: { label: 'Leave', color: 'text-info', bg: 'bg-info/15' },
  H: { label: 'Holiday', color: 'text-accent', bg: 'bg-accent/15' },
};

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
  manufacturingDate?: string;
  expiryDate?: string;
}

export const initialProducts: Product[] = [
  { id: '1', name: 'Wireless Mouse', price: 29.99, stock: 45, category: 'Electronics', sku: 'WM-001' },
  { id: '2', name: 'USB Keyboard', price: 49.99, stock: 30, category: 'Electronics', sku: 'KB-002' },
  { id: '3', name: 'Monitor Stand', price: 39.99, stock: 20, category: 'Accessories', sku: 'MS-003' },
  { id: '4', name: 'Desk Lamp', price: 24.99, stock: 50, category: 'Office', sku: 'DL-004' },
  { id: '5', name: 'Notebook Pack', price: 12.99, stock: 100, category: 'Stationery', sku: 'NP-005' },
  { id: '6', name: 'Pen Set', price: 8.99, stock: 80, category: 'Stationery', sku: 'PS-006' },
  { id: '7', name: 'Webcam HD', price: 59.99, stock: 25, category: 'Electronics', sku: 'WC-007' },
  { id: '8', name: 'Headset Pro', price: 79.99, stock: 15, category: 'Electronics', sku: 'HP-008' },
];

export interface DocumentRecord {
  id: string;
  name: string;
  registeredDate: string;
  expiryDate: string;
  type: string;
}

export const initialDocuments: DocumentRecord[] = [
  { id: '1', name: 'Trade License', registeredDate: '2024-01-15', expiryDate: '2025-01-15', type: 'License' },
  { id: '2', name: 'Work Visa - Ahmed', registeredDate: '2023-06-01', expiryDate: '2025-06-01', type: 'Visa' },
  { id: '3', name: 'Health Insurance', registeredDate: '2024-03-01', expiryDate: '2025-03-01', type: 'Insurance' },
  { id: '4', name: 'Work Visa - Sara', registeredDate: '2023-09-15', expiryDate: '2025-09-15', type: 'Visa' },
  { id: '5', name: 'Office Lease', registeredDate: '2023-01-01', expiryDate: '2026-01-01', type: 'Contract' },
];

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export const initialLeaveRequests: LeaveRequest[] = [
  { id: '1', employeeId: '1', employeeName: 'Ahmed Al-Rashid', type: 'Annual', startDate: '2025-03-10', endDate: '2025-03-14', reason: 'Family vacation', status: 'pending' },
  { id: '2', employeeId: '2', employeeName: 'Sara Johnson', type: 'Sick', startDate: '2025-02-20', endDate: '2025-02-21', reason: 'Medical appointment', status: 'approved' },
  { id: '3', employeeId: '3', employeeName: 'Mohammed Ali', type: 'Personal', startDate: '2025-03-05', endDate: '2025-03-05', reason: 'Personal matters', status: 'pending' },
];
