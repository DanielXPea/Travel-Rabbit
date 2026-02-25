import { relations } from "drizzle-orm/relations";
import { reimbursementClaims, reimbursementItems, expenses, users, trips, emailInvoices, invoices, userSessions } from "./schema";

export const reimbursementItemsRelations = relations(reimbursementItems, ({one}) => ({
	reimbursementClaim: one(reimbursementClaims, {
		fields: [reimbursementItems.claimId],
		references: [reimbursementClaims.id]
	}),
	expense: one(expenses, {
		fields: [reimbursementItems.expenseId],
		references: [expenses.id]
	}),
}));

export const reimbursementClaimsRelations = relations(reimbursementClaims, ({one, many}) => ({
	reimbursementItems: many(reimbursementItems),
	user: one(users, {
		fields: [reimbursementClaims.userId],
		references: [users.id]
	}),
	trip: one(trips, {
		fields: [reimbursementClaims.tripId],
		references: [trips.id]
	}),
}));

export const expensesRelations = relations(expenses, ({one, many}) => ({
	reimbursementItems: many(reimbursementItems),
	user: one(users, {
		fields: [expenses.userId],
		references: [users.id]
	}),
	trip: one(trips, {
		fields: [expenses.tripId],
		references: [trips.id]
	}),
	emailInvoices: many(emailInvoices),
	invoices: many(invoices),
}));

export const tripsRelations = relations(trips, ({one, many}) => ({
	user: one(users, {
		fields: [trips.userId],
		references: [users.id]
	}),
	expenses: many(expenses),
	reimbursementClaims: many(reimbursementClaims),
}));

export const usersRelations = relations(users, ({many}) => ({
	trips: many(trips),
	expenses: many(expenses),
	reimbursementClaims: many(reimbursementClaims),
	userSessions: many(userSessions),
}));

export const emailInvoicesRelations = relations(emailInvoices, ({one}) => ({
	expense: one(expenses, {
		fields: [emailInvoices.expenseId],
		references: [expenses.id]
	}),
}));

export const invoicesRelations = relations(invoices, ({one}) => ({
	expense: one(expenses, {
		fields: [invoices.expenseId],
		references: [expenses.id]
	}),
}));

export const userSessionsRelations = relations(userSessions, ({one}) => ({
	user: one(users, {
		fields: [userSessions.userId],
		references: [users.id]
	}),
}));