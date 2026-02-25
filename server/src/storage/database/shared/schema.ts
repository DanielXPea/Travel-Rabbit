import { pgTable, serial, timestamp, index, foreignKey, varchar, real, text, integer, boolean, jsonb, unique } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const reimbursementItems = pgTable("reimbursement_items", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	claimId: varchar("claim_id", { length: 36 }),
	expenseId: varchar("expense_id", { length: 36 }),
	amount: real().notNull(),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("items_claim_idx").using("btree", table.claimId.asc().nullsLast().op("text_ops")),
	index("items_expense_idx").using("btree", table.expenseId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.claimId],
			foreignColumns: [reimbursementClaims.id],
			name: "reimbursement_items_claim_id_reimbursement_claims_id_fk"
		}),
	foreignKey({
			columns: [table.expenseId],
			foreignColumns: [expenses.id],
			name: "reimbursement_items_expense_id_expenses_id_fk"
		}),
]);

export const trips = pgTable("trips", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	destination: varchar({ length: 255 }),
	startDate: timestamp("start_date", { withTimezone: true, mode: 'string' }),
	endDate: timestamp("end_date", { withTimezone: true, mode: 'string' }),
	status: varchar({ length: 50 }).default('planning').notNull(),
	totalBudget: real("total_budget"),
	description: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
	userId: varchar("user_id", { length: 36 }).notNull(),
}, (table) => [
	index("trips_created_idx").using("btree", table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	index("trips_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("trips_user_idx").using("btree", table.userId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "trips_user_id_users_id_fk"
		}),
]);

export const categories = pgTable("categories", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	name: varchar({ length: 100 }).notNull(),
	icon: varchar({ length: 50 }),
	color: varchar({ length: 20 }),
	sortOrder: integer("sort_order").default(0),
	isDefault: boolean("is_default").default(false),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("categories_active_idx").using("btree", table.isActive.asc().nullsLast().op("bool_ops")),
	index("categories_sort_idx").using("btree", table.sortOrder.asc().nullsLast().op("int4_ops")),
]);

export const reimbursementTemplates = pgTable("reimbursement_templates", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	description: text(),
	categoryRules: jsonb("category_rules"),
	requiredFields: jsonb("required_fields"),
	approvalFlow: jsonb("approval_flow"),
	isDefault: boolean("is_default").default(false),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("templates_active_idx").using("btree", table.isActive.asc().nullsLast().op("bool_ops")),
]);

export const phoneVerificationCodes = pgTable("phone_verification_codes", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
	code: varchar({ length: 6 }).notNull(),
	type: varchar({ length: 20 }).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	usedAt: timestamp("used_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("phone_codes_expires_idx").using("btree", table.expiresAt.asc().nullsLast().op("timestamptz_ops")),
	index("phone_codes_phone_idx").using("btree", table.phoneNumber.asc().nullsLast().op("text_ops")),
]);

export const expenses = pgTable("expenses", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	tripId: varchar("trip_id", { length: 36 }),
	amount: real().notNull(),
	currency: varchar({ length: 10 }).default('CNY'),
	category: varchar({ length: 100 }).notNull(),
	subCategory: varchar("sub_category", { length: 100 }),
	location: varchar({ length: 255 }),
	paymentMethod: varchar("payment_method", { length: 50 }),
	expenseDate: timestamp("expense_date", { withTimezone: true, mode: 'string' }).notNull(),
	description: text(),
	merchantName: varchar("merchant_name", { length: 255 }),
	screenshotUrl: varchar("screenshot_url", { length: 500 }),
	rawOcrText: text("raw_ocr_text"),
	status: varchar({ length: 50 }).default('pending').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
	userId: varchar("user_id", { length: 36 }).notNull(),
}, (table) => [
	index("expenses_category_idx").using("btree", table.category.asc().nullsLast().op("text_ops")),
	index("expenses_date_idx").using("btree", table.expenseDate.asc().nullsLast().op("timestamptz_ops")),
	index("expenses_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("expenses_trip_idx").using("btree", table.tripId.asc().nullsLast().op("text_ops")),
	index("expenses_user_idx").using("btree", table.userId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "expenses_user_id_users_id_fk"
		}),
	foreignKey({
			columns: [table.tripId],
			foreignColumns: [trips.id],
			name: "expenses_trip_id_trips_id_fk"
		}),
]);

export const reimbursementClaims = pgTable("reimbursement_claims", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	tripId: varchar("trip_id", { length: 36 }),
	title: varchar({ length: 255 }).notNull(),
	totalAmount: real("total_amount").notNull(),
	currency: varchar({ length: 10 }).default('CNY'),
	status: varchar({ length: 50 }).default('draft').notNull(),
	submitDate: timestamp("submit_date", { withTimezone: true, mode: 'string' }),
	approvedDate: timestamp("approved_date", { withTimezone: true, mode: 'string' }),
	approverName: varchar("approver_name", { length: 100 }),
	pdfUrl: varchar("pdf_url", { length: 500 }),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
	userId: varchar("user_id", { length: 36 }).notNull(),
}, (table) => [
	index("claims_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("claims_trip_idx").using("btree", table.tripId.asc().nullsLast().op("text_ops")),
	index("claims_user_idx").using("btree", table.userId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "reimbursement_claims_user_id_users_id_fk"
		}),
	foreignKey({
			columns: [table.tripId],
			foreignColumns: [trips.id],
			name: "reimbursement_claims_trip_id_trips_id_fk"
		}),
]);

export const emailInvoices = pgTable("email_invoices", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	expenseId: varchar("expense_id", { length: 36 }),
	emailSubject: varchar("email_subject", { length: 500 }),
	emailFrom: varchar("email_from", { length: 255 }),
	emailDate: timestamp("email_date", { withTimezone: true, mode: 'string' }),
	attachmentUrl: varchar("attachment_url", { length: 500 }),
	invoiceData: jsonb("invoice_data"),
	status: varchar({ length: 50 }).default('pending').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("email_invoices_expense_idx").using("btree", table.expenseId.asc().nullsLast().op("text_ops")),
	index("email_invoices_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.expenseId],
			foreignColumns: [expenses.id],
			name: "email_invoices_expense_id_expenses_id_fk"
		}),
]);

export const invoices = pgTable("invoices", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	expenseId: varchar("expense_id", { length: 36 }),
	type: varchar({ length: 50 }).notNull(),
	url: varchar({ length: 500 }).notNull(),
	invoiceNo: varchar("invoice_no", { length: 100 }),
	invoiceCode: varchar("invoice_code", { length: 50 }),
	amount: real(),
	taxAmount: real("tax_amount"),
	issueDate: timestamp("issue_date", { withTimezone: true, mode: 'string' }),
	sellerName: varchar("seller_name", { length: 255 }),
	buyerName: varchar("buyer_name", { length: 255 }),
	status: varchar({ length: 50 }).default('pending').notNull(),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("invoices_expense_idx").using("btree", table.expenseId.asc().nullsLast().op("text_ops")),
	index("invoices_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("invoices_type_idx").using("btree", table.type.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.expenseId],
			foreignColumns: [expenses.id],
			name: "invoices_expense_id_expenses_id_fk"
		}),
]);

export const users = pgTable("users", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	username: varchar({ length: 20 }),
	password: varchar({ length: 100 }),
	email: varchar({ length: 100 }),
	phoneNumber: varchar("phone_number", { length: 20 }),
	wechatOpenid: varchar("wechat_openid", { length: 100 }),
	wechatUnionid: varchar("wechat_unionid", { length: 100 }),
	nickname: varchar({ length: 100 }),
	avatar: varchar({ length: 500 }),
	loginType: varchar("login_type", { length: 20 }).notNull(),
	status: varchar({ length: 20 }).default('active').notNull(),
	lastLoginAt: timestamp("last_login_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("users_phone_idx").using("btree", table.phoneNumber.asc().nullsLast().op("text_ops")),
	index("users_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("users_wechat_idx").using("btree", table.wechatOpenid.asc().nullsLast().op("text_ops")),
	index("users_email_idx").using("btree", table.email.asc().nullsLast().op("text_ops")),
	index("users_username_idx").using("btree", table.username.asc().nullsLast().op("text_ops")),
	unique("users_phone_number_unique").on(table.phoneNumber),
	unique("users_wechat_openid_unique").on(table.wechatOpenid),
	unique("users_username_unique").on(table.username),
	unique("users_email_unique").on(table.email),
]);

export const userSessions = pgTable("user_sessions", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	userId: varchar("user_id", { length: 36 }).notNull(),
	token: varchar({ length: 500 }).notNull(),
	refreshToken: varchar("refresh_token", { length: 500 }),
	deviceInfo: jsonb("device_info"),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("sessions_expires_idx").using("btree", table.expiresAt.asc().nullsLast().op("timestamptz_ops")),
	index("sessions_refresh_idx").using("btree", table.refreshToken.asc().nullsLast().op("text_ops")),
	index("sessions_token_idx").using("btree", table.token.asc().nullsLast().op("text_ops")),
	index("sessions_user_idx").using("btree", table.userId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_sessions_user_id_users_id_fk"
		}),
	unique("user_sessions_token_unique").on(table.token),
	unique("user_sessions_refresh_token_unique").on(table.refreshToken),
]);

// 邮箱验证码表
export const emailVerificationCodes = pgTable("email_verification_codes", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	email: varchar({ length: 100 }).notNull(),
	code: varchar({ length: 6 }).notNull(),
	type: varchar({ length: 20 }).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	usedAt: timestamp("used_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("email_codes_email_idx").using("btree", table.email.asc().nullsLast().op("text_ops")),
	index("email_codes_expires_idx").using("btree", table.expiresAt.asc().nullsLast().op("timestamptz_ops")),
]);
