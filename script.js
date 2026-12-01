/* -------------------- STATE -------------------- */

const stateObj = {
	tripName: 'My Trip',
	members: [
		{ id: 'p1', name: 'Black' },
		{ id: 'p2', name: 'Lou' },
		{ id: 'p3', name: 'Kidd' },
		{ id: 'p4', name: 'Slick' }
	],
	expenses: [
		{
			id: 'e1',
			createdAt: Date.now() - 5 * 86400000, // 5 days ago (oldest)
			description: 'Groceries',
			amount: 60,
			paidBy: 'p2',
			category: 'food',
			splitType: 'equal',
			splitBetween: ['p1', 'p2', 'p3', 'p4'],
			customAmounts: null
			// 60 / 4 = 15.00 exactly — sanity-check baseline, no remainder to worry about
		},
		{
			id: 'e2',
			createdAt: Date.now() - 4 * 86400000, // 4 days ago
			description: 'Taxi to airport',
			amount: 37,
			paidBy: 'p2',
			category: 'transport',
			splitType: 'equal',
			splitBetween: ['p2', 'p3', 'p4'], // Black deliberately left out
			customAmounts: null
			// 37 / 3 = 12.3333... — forces your remainder-to-payer logic to fire
		},
		{
			id: 'e3',
			createdAt: Date.now() - 3 * 86400000, // 3 days ago
			description: 'Museum tickets',
			amount: 42.5,
			paidBy: 'p2',
			category: 'activities',
			splitType: 'custom',
			splitBetween: ['p2', 'p3', 'p4'], // Black not in this one at all
			customAmounts: { p2: 15.0, p3: 12.5, p4: 15.0 }
			// sums exactly to 42.50 — should pass customSplitIsValid
		},
		{
			id: 'e4',
			createdAt: Date.now() - 2 * 86400000, // 2 days ago
			description: '',
			amount: 18.75,
			paidBy: 'p4',
			category: 'general',
			splitType: 'equal',
			splitBetween: ['p2', 'p4'],
			customAmounts: null
			// blank description -> should render/save as "Untitled expense"
			// 18.75 / 2 = 9.375 -> another rounding case, only 2 people this time
		},
		{
			id: 'e5',
			createdAt: Date.now() - 1 * 86400000, // 1 day ago (newest sample)
			description: "Dinner — Lou's treat",
			amount: 100,
			paidBy: 'p2',
			category: 'food',
			splitType: 'custom',
			splitBetween: ['p1', 'p2', 'p3', 'p4'],
			customAmounts: { p1: 20, p2: 40, p3: 20, p4: 20 }
			// payer (Lou) is ALSO in the split and owes their own $40 share of it —
			// good check that your balance engine doesn't just zero out the payer
		}
	],
	editingId: null,
	filters: {
		personId: 'all',
		category: 'all',
		sortBy: 'date-desc',
		search: ''
	}
};

/* -------------------- DOM REFERENCES (the ONLY place static elements are looked up) -------------------- */

const elements = {
	//DOM Elements for Initial Setup
	tripName: document.querySelector('#tripNameInput'),
	tripNameBadge: document.querySelector('#tripNameBadge'),
	setupMemberName: document.querySelector('#setupPersonNameInput'),
	addPersonButton: document.querySelector('#setupAddPersonBtn'),
	memberCount: document.querySelector('#memberCountBadge'),
	expenseCount: document.querySelector('#expenseCountBadge'),
	totalSpent: document.querySelector('#totalSpentBadge'),
	memberListContainer: document.querySelector('#setupMembersList'),
	setupMemberCountLabel: document.querySelector('#setupMemberCountLabel'),
	setupMemberWarning: document.querySelector('#setupMemberWarning'),
	setupMemberWarningText: document.querySelector('#setupMemberWarningText'),

	//DOM Elements for Adding Expenses
	addExpenseSplitRows: document.querySelector('#addExpenseSplitRows'),

	//DOM Element for Expense Form Input
	addExpenseHeading: document.querySelector('#addExpenseHeading'),
	expenseDescription: document.querySelector(`#addExpenseDescriptionInput`),
	expenseAmount: document.querySelector('#addExpenseAmountInput'),
	expensePayer: document.querySelector('#addExpensePayerSelect'),
	expenseCategory: document.querySelector('#addExpenseCategorySelect'),
	splitEqualRadio: document.querySelector('#addExpenseSplitEqualRadio'),
	splitCustomRadio: document.querySelector('#addExpenseSplitCustomRadio'),
	expenseSplitTableContainer: document.querySelector('#addExpenseSplitTable'),
	addExpenseButton: document.querySelector('#addExpenseSaveBtn'),
	addExpenseCancelButton: document.querySelector('#addExpenseCancelBtn'),

	//DOM Elements for Expense Form Feedback (hidden by default in index.html)
	expenseAmountError: document.querySelector('#addExpenseAmountError'),
	expenseShortfallRow: document.querySelector('#addExpenseShortfallRow'),
	expenseShortfallAmount: document.querySelector('#addExpenseShortfallAmount'),
	expenseProblemsLabel: document.querySelector('#addExpenseProblemsLabel'),
	expenseProblemsText: document.querySelector('#addExpenseProblemsText'),

	//DOM Elements for Expense List
	expensesRows: document.querySelector('#expensesRows'),

	//DOM Elements for Filters
	expensesSearchInput: document.querySelector('#expensesSearchInput'),
	expensesPersonFilterSelect: document.querySelector(
		'#expensesPersonFilterSelect'
	),
	expensesCategoryFilterSelect: document.querySelector(
		'#expensesCategoryFilterSelect'
	),
	expensesSortSelect: document.querySelector('#expensesSortSelect'),
	clearFilterButton: document.querySelector('#expensesClearAllLink'),

	expenseFilterSummary: document.querySelector('#expensesFilterSummary'),
	expenseActiveFilterChips: document.querySelector('#expensesActiveFilterChip'),

	expensesSidebarBalances: document.querySelector(
		'#expensesSidebarBalanceList'
	),
	expensesSidebarBalanceSum: document.querySelector(
		'#expensesSidebarBalanceSum'
	),

	settleUpList: document.querySelector('#settleUpList'),

	//DOM Elements for Summary Page
	summaryTotalSpent: document.querySelector('#summaryTotalSpent'),
	summaryAverageExpense: document.querySelector('#summaryAverageExpense'),
	summaryPerHead: document.querySelector('#summaryPerHead'),
	summaryTopSpender: document.querySelector('#summaryTopSpender'),
	summaryTopSpenderDetail: document.querySelector('#summaryTopSpenderDetail'),
	perHeadBadge: document.querySelector('#perHeadBadge'),
	expensesSidebarTotal: document.querySelector('#expensesSidebarTotal'),
	expensesSidebarMeta: document.querySelector('#expensesSidebarMeta'),
	summaryCategoryBreakdown: document.querySelector('#summaryCategoryBreakdown'),

	//DOM Elements for Share Page
	shareSummaryText: document.querySelector('#shareSummaryText'),
	shareCopyButton: document.querySelector('#shareCopyBtn'),
	shareCopiedBadge: document.querySelector('#shareCopiedBadge'),
	shareFallbackWarning: document.querySelector('#shareFallbackWarning'),

	balancesCardsGrid: document.querySelector('#balancesCardsGrid'),
	balancesSubtitle: document.querySelector('#balancesSubtitle'),
	balancesSumBadge: document.querySelector('#balancesSumBadge'),

	settleUpIntro: document.querySelector('#settleUpIntro'),
	settleUpPaymentCount: document.querySelector('#settleUpPaymentCount'),
	settleUpMoneyMoved: document.querySelector('#settleUpMoneyMoved'),

	summarySpendVsShareRows: document.querySelector('#summarySpendVsShareRows')
};

const CATEGORY_BAR_COLORS = [
	'bg-gradient-to-r from-indigo-600 to-indigo-500',
	'bg-gradient-to-r from-violet-500 to-violet-400',
	'bg-gradient-to-r from-teal-500 to-emerald-400',
	'bg-gradient-to-r from-sky-500 to-sky-400'
];

//Avatar colours: each person keeps the same colour everywhere in the app
const AVATAR_COLORS = [
	'bg-indigo-500',
	'bg-violet-500',
	'bg-teal-500',
	'bg-sky-500',
	'bg-rose-500',
	'bg-amber-500'
];

//Category pill colours (full class names so the Tailwind CDN can see them)
const CATEGORY_PILL_CLASSES = {
	general: 'bg-slate-100 text-slate-600',
	lodging: 'bg-violet-50 text-violet-700',
	food: 'bg-amber-50 text-amber-700',
	transport: 'bg-sky-50 text-sky-700',
	activities: 'bg-teal-50 text-teal-700',
	shopping: 'bg-rose-50 text-rose-700',
	other: 'bg-slate-100 text-slate-600'
};

let copiedTimer = null;

/* ==================== TRIP-2: MEMBERS ==================== */

//Adding and Removing Person to People Object
function addPerson(rawName) {
	const userInput = normalizeName(rawName);

	const alreadyEntered = stateObj.members.some(
		(person) => normalizeName(person.name) === userInput
	);

	if (!userInput) {
		showMemberWarning('Enter a name.');
		return;
	}

	if (alreadyEntered) {
		showMemberWarning(`${displayName(userInput)} is already on this trip.`);
		return;
	}

	hideMemberWarning();

	const newPerson = {
		id: crypto.randomUUID(),
		name: displayName(userInput)
	};

	//Adding Person Object to People Array
	stateObj.members = [...stateObj.members, newPerson];
	renderAll();
}

function removePerson(personId) {
	const personIdName =
		stateObj.members.find((person) => person.id === personId)?.name ??
		'Unknown';

	//Checking whether the person appears in any expense
	const balanceCount = countExpensesFor(personId);

	if (balanceCount > 0) {
		//Block removal while they are still in an expense
		showMemberWarning(
			`${personIdName} is in ${balanceCount} ${pluralize(balanceCount, 'expense', 'expenses')}. Delete those expenses first.`
		);
		return;
	} else {
		//Filter the Person and Rerender
		hideMemberWarning();
		stateObj.members = stateObj.members.filter(
			(person) => person.id !== personId
		);
		stateObj.filters.personId = 'all';
		renderAll();
	}
}

//Rendering people chips from the members array
function renderMemberChips() {
	const memberPillRow = stateObj.members
		.map((person) => {
			return `<span data-person="${person.id}" class="flex items-center gap-2 pl-1 pr-1.5 py-1 rounded-full bg-white/80 ring-1 ring-slate-200/80 text-sm font-medium"><span class="w-6 h-6 rounded-full ${avatarClass(person.id)} text-white text-xs flex items-center justify-center font-semibold">${escapeHTML(person.name.charAt(0).toUpperCase())}</span>${escapeHTML(person.name)} <button type="button" aria-label="Remove ${escapeHTML(person.name)}" class="remove-person-button w-6 h-6 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">×</button></span>`;
		})
		.join('');

	//Adding Elements to Inner HTML
	elements.memberListContainer.innerHTML = memberPillRow;
	const memberTotal = stateObj.members.length;
	elements.setupMemberCountLabel.textContent = `${memberTotal} added`;
}

/* ==================== TRIP-3: EXPENSE FORM ==================== */

function populatePayerDropdown() {
	const expensePayers = stateObj.members
		.map((person) => {
			return `<option value='${person.id}'>${escapeHTML(person.name)}</option>`;
		})
		.join('');

	elements.expensePayer.innerHTML = expensePayers;
}

function populateSplitCheckboxes() {
	const splitRowsHTML = stateObj.members
		.map((person) => {
			return `<div data-person-id="${person.id}" 
		class="grid grid-cols-[28px_1fr_120px_80px] gap-3 px-4 py-3 border-t border-slate-100 items-center text-sm">
			<input
				aria-label="Split with ${escapeHTML(person.name)}"
				type="checkbox"
				class="split-person-checkbox w-4 h-4"
				data-person-id="${person.id}"
			/>
			<span class="flex items-center gap-2">
				<span
					class="w-5 h-5 rounded-full ${avatarClass(person.id)} text-white text-[10px] flex items-center justify-center font-semibold"
					>${escapeHTML(person.name.charAt(0).toUpperCase())}</span
				>${escapeHTML(person.name)}</span
			>
			<input
				aria-label="Amount for ${escapeHTML(person.name)}"
				type="text"
				inputmode="decimal"
				class="split-person-amount border border-slate-300 rounded-md px-2 py-1 bg-white w-full disabled:bg-slate-100 disabled:text-slate-400"
				data-person-id="${person.id}"
				value=""
			/>
			<span class="text-right text-slate-500 split-person-share" data-person-id="${person.id}">—</span>
		</div>`;
		})
		.join('');

	elements.addExpenseSplitRows.innerHTML = splitRowsHTML;
	syncSplitUI();
}

function getCheckedSplitPersonIds() {
	// Rows are rendered by JS, so search INSIDE the static rows container
	const peopleCheckbox = elements.addExpenseSplitRows.querySelectorAll(
		'.split-person-checkbox'
	);
	const peopleCheckboxArr = [...peopleCheckbox];

	//Filtered Checked Boxes
	const checkedPeople = peopleCheckboxArr.filter(
		(checkbox) => checkbox.checked
	);

	return checkedPeople.map((person) => person.dataset.personId);
}

function getCustomAmounts(checkedPersonId) {
	const customAmountObj = checkedPersonId.reduce((accumulator, currentItem) => {
		// Rows are rendered by JS, so search INSIDE the static rows container
		const splitAmount = elements.addExpenseSplitRows.querySelector(
			`.split-person-amount[data-person-id="${currentItem}"]`
		);

		accumulator[currentItem] = Number(splitAmount.value);
		return accumulator;
	}, {});

	return customAmountObj;
}

function validateExpenseForm({
	amountText,
	splitType,
	splitBetween,
	customAmounts
}) {
	const problems = [];
	const amount = parseAmount(amountText);

	//Amount Rule
	if (Number.isNaN(amount)) {
		problems.push({
			field: 'amount',
			message: 'Enter an amount greater than zero.'
		});
	}

	//Split People Rule
	if (splitBetween.length < 1) {
		problems.push({ field: 'split', message: 'Pick at least one person.' });
	}

	//Split Type Rule
	if (splitType === 'custom') {
		const customValues = Object.values(customAmounts);
		const hasBadValue = customValues.some(
			(value) => !Number.isFinite(value) || value < 0
		);

		if (hasBadValue) {
			problems.push({
				field: 'custom',
				message: 'Enter amounts of 0 or more.'
			});
		} else if (
			!Number.isNaN(amount) &&
			!splitCalculator.customSplitIsValid(amount, customAmounts)
		) {
			const difference =
				amount -
				customValues.reduce((acc, currentValue) => acc + currentValue, 0);
			const message =
				difference > 0
					? `${formatMoney(difference)} short`
					: `${formatMoney(Math.abs(difference))} over`;
			problems.push({ field: 'custom', message: message });
		}
	}

	return problems;
}

/* ==================== TRIP-5: SPLIT CALCULATOR ==================== */

const splitCalculator = (() => {
	//Using Closures for Calculator

	//Private Function for Closure
	function equalSplit(amount, memberIds, payerId) {
		const totalCents = Math.round(amount * 100);
		const baseCentShare = Math.floor(totalCents / memberIds.length);
		const leftoverCents = totalCents - baseCentShare * memberIds.length;
		const equalSplitAmount = memberIds.reduce((accumulator, currentMember) => {
			if (currentMember === payerId) {
				accumulator[currentMember] = (baseCentShare + leftoverCents) / 100;
			} else {
				accumulator[currentMember] = baseCentShare / 100;
			}
			return accumulator;
		}, {});

		return equalSplitAmount;
	}

	//Returned Function within Object
	function customSplitIsValid(amount, customAmounts) {
		const customAmountValues = Object.values(customAmounts);
		const sum = customAmountValues.reduce(
			(accumulator, currentValue) => accumulator + currentValue,
			0
		);
		return Math.abs(sum - amount) < 0.01;
	}

	//Return Function with Object
	function getShares(expense) {
		if (expense.splitType === 'custom') {
			return expense.customAmounts;
		} else {
			return equalSplit(expense.amount, expense.splitBetween, expense.paidBy);
		}
	}

	//Function Returning Object with 2 Functions via Closure
	return { customSplitIsValid, getShares };
})();

/* ==================== TRIP-4 / TRIP-8: EXPENSE LIST ==================== */

//Rendering Expenses from Expense Array
function renderExpenseList() {
	const visibleExpenses = getFilteredSortedExpenses();

	let rowsHTML;
	if (stateObj.expenses.length === 0) {
		rowsHTML = `<div class="flex flex-col items-center text-center gap-3 py-12 px-6">
									<span class="w-12 h-12 rounded-2xl bg-indigo-50 ring-1 ring-indigo-100 text-indigo-500 flex items-center justify-center" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></span>
									<p class="text-xl font-bold">No expenses yet</p>
									<p class="text-sm text-slate-500 max-w-xs">
										Log the first thing someone paid for and balances start filling in.
									</p>
									<button
										type="button"
										class="tab-btn btn-primary mt-1"
										data-target="screen-02"
									>
										Add expense
									</button>
								</div>`;
	} else if (visibleExpenses.length === 0) {
		rowsHTML = `<div class="flex flex-col items-center text-center gap-3 py-12 px-6">
									<span class="w-12 h-12 rounded-2xl bg-slate-50 ring-1 ring-slate-200 text-slate-400 flex items-center justify-center" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
									<p class="text-xl font-bold">Nothing matches these filters</p>
									<p class="text-sm text-slate-500 max-w-xs">
										Try a different person or category, or clear the filters to see every expense.
									</p>
									<button
										type="button"
										class="clear-filters-btn btn-quiet mt-1"
									>
										Clear filters
									</button>
								</div>`;
	} else {
		rowsHTML = visibleExpenses
			.map((expense) => {
				const payer = stateObj.members.find(
					(person) => expense.paidBy === person.id
				);
				// || (not ??) because a blank description is '' — falsy, but not null
				const descriptionText = escapeHTML(
					expense.description || 'Untitled expense'
				);
				// map + find + join: turn split ids into a readable list of names
				const splitNames = expense.splitBetween
					.map(
						(id) =>
							stateObj.members.find((person) => person.id === id)?.name ??
							'Unknown'
					)
					.join(', ');
				// Row grid MUST match the static header grid in index.html exactly
				return `<div
									data-expense-id="${expense.id}"
									class="grid grid-cols-[32px_minmax(0,1fr)_88px_120px] gap-3 px-5 py-3 min-h-[64px] border-t border-slate-100 items-center text-sm hover:bg-white/50 transition-colors duration-700"
								>
									<span
										class="w-8 h-8 rounded-full ${avatarClass(expense.paidBy)} text-white text-xs flex items-center justify-center font-semibold"
										title="Paid by ${escapeHTML(payer?.name ?? 'Unknown')}"
										>${escapeHTML(payer?.name?.charAt(0).toUpperCase() ?? 'U')}</span
									>
									<div class="min-w-0">
										<p class="font-medium truncate">${descriptionText}</p>
										<p class="flex items-center gap-2 mt-0.5 text-xs text-slate-500 min-w-0">
											<span class="shrink-0 px-2 py-0.5 rounded-full ${categoryPillClass(expense.category)}"
												>${escapeHTML(initialCapString(expense.category))}</span
											>
											<span class="truncate">${escapeHTML(payer?.name ?? 'Unknown')} paid · split with ${escapeHTML(splitNames)}</span>
										</p>
									</div>
									<span class="text-right font-semibold tabular-nums">${formatMoney(expense.amount)}</span>
									<div class="flex items-center justify-end gap-1">
										<button
											type="button"
											class="edit-expense-btn tab-btn px-2 py-1 rounded-md text-indigo-600 text-xs font-medium hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
											data-expense-id="${expense.id}"
											data-target="screen-02"
											aria-label="Edit ${descriptionText}"
										>
											Edit
										</button>
										<button
											type="button"
											class="delete-expense-btn px-2 py-1 rounded-md text-red-600 text-xs font-medium hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
											data-expense-id="${expense.id}"
											aria-label="Delete ${descriptionText}"
										>
											Delete
										</button>
									</div>
								</div>`;
			})
			.join('');
	}

	elements.expensesRows.innerHTML = rowsHTML;
	renderFilterSummary(visibleExpenses);
}

function getFilteredSortedExpenses() {
	//Start with every expense, then narrow it down
	let filteredExpenses;

	//Check The First Active Filter
	if (stateObj.filters.personId === 'all') {
		filteredExpenses = stateObj.expenses;
	} else {
		filteredExpenses = stateObj.expenses.filter((expense) => {
			return (
				stateObj.filters.personId === expense.paidBy ||
				expense.splitBetween.includes(stateObj.filters.personId)
			);
		});
	}

	//Chaining Filter with Another If/Else Block
	if (stateObj.filters.category !== 'all') {
		filteredExpenses = filteredExpenses.filter(
			(expense) => expense.category === stateObj.filters.category
		);
	}

	if (stateObj.filters.search) {
		filteredExpenses = filteredExpenses.filter((expense) => {
			return (
				expense.description.trim().toLowerCase() || 'untitled expense'
			).includes(stateObj.filters.search);
		});
	}

	//Copy before sorting so stateObj.expenses keeps its original order
	if (stateObj.filters.sortBy.includes('date')) {
		filteredExpenses =
			stateObj.filters.sortBy === 'date-asc'
				? [...filteredExpenses].sort((a, b) => a.createdAt - b.createdAt)
				: [...filteredExpenses].sort((a, b) => b.createdAt - a.createdAt);
	} else if (stateObj.filters.sortBy.includes('amount')) {
		filteredExpenses =
			stateObj.filters.sortBy === 'amount-asc'
				? [...filteredExpenses].sort((a, b) => a.amount - b.amount)
				: [...filteredExpenses].sort((a, b) => b.amount - a.amount);
	}

	return filteredExpenses;
}

function deleteExpense(expenseId) {
	//If the expense being edited is deleted, reset the form first
	if (stateObj.editingId === expenseId) resetExpenseForm();

	const filteredExpenses = stateObj.expenses.filter(
		(expense) => expense.id !== expenseId
	);
	stateObj.expenses = filteredExpenses;
	renderAll();
}

function startEditingExpense(expenseId) {
	//Finding the Expense to Edit
	const expense = stateObj.expenses.find((expense) => expense.id === expenseId);

	if (!expense) return;

	stateObj.editingId = expenseId;

	//Set Fields to Expense Information
	elements.expenseDescription.value = expense.description;
	elements.expenseAmount.value = expense.amount.toFixed(2);
	elements.expensePayer.value = expense.paidBy;
	elements.expenseCategory.value = expense.category;

	//Setting the Boxes based on the Expense
	if (expense.splitType === 'custom') {
		elements.splitCustomRadio.checked = true;
	} else {
		elements.splitEqualRadio.checked = true;
	}

	const boxes = elements.addExpenseSplitRows.querySelectorAll(
		'.split-person-checkbox'
	);

	boxes.forEach((box) => {
		const personId = box.dataset.personId;
		box.checked = expense.splitBetween.includes(personId);
	});

	//Setting the Amount Value based on the Expense
	const amountInputs = elements.addExpenseSplitRows.querySelectorAll(
		'.split-person-amount'
	);

	amountInputs.forEach((input) => {
		const personId = input.dataset.personId;
		if (expense.splitType === 'custom') {
			input.value = expense.customAmounts[personId] ?? '';
		} else {
			input.value = '';
		}
	});

	elements.addExpenseHeading.textContent = 'Edit expense';
	elements.addExpenseButton.textContent = 'Save changes';

	setTimeout(() => {
		elements.expenseDescription.focus();
	}, 0);

	clearFormErrors();
	syncSplitUI();
}

function cancelEditingExpense() {
	resetExpenseForm();
}

/* ==================== TRIP-6: BALANCE ENGINE ==================== */

function computeBalances() {
	//Create New Map for Shares
	const balanceMap = new Map(stateObj.members.map((person) => [person.id, 0]));

	//Reduces Shares into Map
	const balances = stateObj.expenses.reduce((accumulator, expense) => {
		//Determine Shares based on Split Type
		const shares = splitCalculator.getShares(expense);

		//Getting and Setting Payer Share
		const payerCurrent = accumulator.get(expense.paidBy);
		accumulator.set(expense.paidBy, payerCurrent + expense.amount);

		//Retrieving shares
		const shareMembers = Object.keys(shares);

		//Filters the Share List with Split Between
		const filteredMembers = expense.splitBetween.filter((memberId) =>
			shareMembers.includes(memberId)
		);

		//Loop Over Filter Member and Map their Values
		filteredMembers.forEach((member) => {
			const memberCurrent = accumulator.get(member);
			accumulator.set(member, memberCurrent - shares[member]);
		});

		return accumulator;
	}, balanceMap);

	return balances;
}

function renderBalances(balances) {
	const balancesArr = Array.from(balances, ([id, balance]) => ({
		id,
		name:
			stateObj.members.find((person) => person.id === id)?.name || 'Unknown',
		balance
	}));

	const sortedBalanceArr = [...balancesArr].sort(
		(a, b) => b.balance - a.balance
	);

	const largestBalance = Math.max(
		...sortedBalanceArr.map((row) => Math.abs(row.balance))
	);

	const balancesHTML = sortedBalanceArr
		.map((row) => {
			const isOwed = row.balance > 0.005;
			const owes = row.balance < -0.005;
			const sign = isOwed ? '+' : owes ? '−' : '';
			const amountText = `${sign}${formatMoney(Math.abs(row.balance))}`;
			const amountColorClass = isOwed
				? 'text-emerald-700'
				: owes
					? 'text-red-600'
					: 'text-slate-400';
			const barColorClass = isOwed ? 'bg-emerald-500' : 'bg-red-500';
			const barWidth =
				largestBalance === 0
					? 0
					: (Math.abs(row.balance) / largestBalance) * 100;

			return `<div data-person="${row.id}">
						<div class="flex justify-between mb-1">
							<span>${escapeHTML(row.name)}</span>
							<span class="font-semibold tabular-nums ${amountColorClass}">${amountText}</span>
						</div>
						<div class="h-2 rounded-full bg-slate-100">
							<div class="h-2 rounded-full ${barColorClass}" style="width: ${barWidth}%"></div>
						</div>
					</div>`;
		})
		.join('');

	elements.expensesSidebarBalances.innerHTML = balancesHTML;

	const balanceSum = sortedBalanceArr.reduce(
		(sum, row) => sum + row.balance,
		0
	);

	if (Math.abs(balanceSum) > 0.005) {
		console.warn('Balances do not sum to zero', balanceSum);
	}

	const displaySum = Math.abs(balanceSum) < 0.005 ? 0 : balanceSum;
	elements.expensesSidebarBalanceSum.textContent = `sums to ${formatMoney(displaySum)}`;
}

function renderBalanceCards(balances) {
	const payer = computeSummary().paidByPerson;
	const ownShare = computeOwnShares();

	const balancesArr = Array.from(balances, ([id, balance]) => ({
		id,
		name:
			stateObj.members.find((person) => person.id === id)?.name || 'Unknown',
		balance
	}));

	const sortedBalanceArr = [...balancesArr].sort(
		(a, b) => b.balance - a.balance
	);

	if (sortedBalanceArr.length < 1) {
		elements.balancesCardsGrid.innerHTML = `<p class="text-sm text-slate-400 sm:col-span-2 lg:col-span-4">Add people to see balances.</p>`;
		elements.balancesSubtitle.textContent = 'No one is on this trip yet.';
		elements.balancesSumBadge.textContent = `Sums to $0.00`;
		return;
	}

	const cardBalanceHTML = sortedBalanceArr
		.map((card) => {
			let statusLabel;
			let statusPillClasses;
			let statusTextClass;
			let balanceText;

			if (card.balance > 0.005) {
				statusLabel = 'is owed';
				statusPillClasses = 'bg-emerald-50 text-emerald-700';
				statusTextClass = 'text-emerald-700';
				balanceText = `+${formatMoney(Math.abs(card.balance))}`;
			} else if (card.balance < -0.005) {
				statusLabel = 'owes';
				statusPillClasses = 'bg-red-50 text-red-700';
				statusTextClass = 'text-red-600';
				balanceText = `−${formatMoney(Math.abs(card.balance))}`;
			} else {
				statusLabel = 'settled';
				statusPillClasses = 'bg-slate-100 text-slate-500';
				statusTextClass = 'text-slate-400';
				balanceText = formatMoney(0);
			}

			return `<div
							data-person="${card.id}"
							class="glass rounded-3xl p-5 flex flex-col gap-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
						>
							<div class="flex items-center justify-between gap-3">
								<span class="flex items-center gap-2 min-w-0">
									<span
										class="shrink-0 w-8 h-8 rounded-full ${avatarClass(card.id)} text-white text-sm flex items-center justify-center font-semibold"
										>${escapeHTML(card.name[0].toUpperCase())}</span
									>
									<span class="font-medium truncate">${escapeHTML(card.name)}</span>
								</span>
								<span class="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${statusPillClasses}"
									>${statusLabel}</span
								>
							</div>
							<p class="text-3xl font-bold tabular-nums ${statusTextClass}">${balanceText}</p>
							<dl class="flex flex-col gap-1.5 text-sm border-t border-slate-100 pt-3">
								<div class="flex justify-between">
									<dt class="text-slate-500">Paid out</dt>
									<dd class="font-medium tabular-nums">${formatMoney(payer[card.id] ?? 0)}</dd>
								</div>
								<div class="flex justify-between">
									<dt class="text-slate-500">Own share</dt>
									<dd class="font-medium tabular-nums">${formatMoney(ownShare[card.id] ?? 0)}</dd>
								</div>
								<div class="flex justify-between">
									<dt class="text-slate-500">Expenses</dt>
									<dd class="font-medium tabular-nums">${countExpensesFor(card.id)}</dd>
								</div>
							</dl>
						</div>`;
		})
		.join('');

	elements.balancesCardsGrid.innerHTML = cardBalanceHTML;

	const owedCount = sortedBalanceArr.filter(
		(row) => row.balance > 0.005
	).length;
	const owesCount = sortedBalanceArr.filter(
		(row) => row.balance < -0.005
	).length;

	if (owedCount === 0 && owesCount === 0) {
		elements.balancesSubtitle.textContent = 'Everyone is settled.';
	} else {
		elements.balancesSubtitle.textContent = `${owedCount} ${pluralize(owedCount, 'person is', 'people are')} owed, ${owesCount} ${pluralize(owesCount, 'owes', 'owe')}.`;
	}

	const sum = sortedBalanceArr.reduce((acc, row) => {
		return acc + row.balance;
	}, 0);

	elements.balancesSumBadge.textContent = `Sums to ${formatMoney(sum)}`;
}

/* ==================== TRIP-7: SETTLE-UP ALGORITHM ==================== */

function computeSettlements(balancesMap) {
	//Turn the Balances Map into an Array of Objects
	const mainBalances = Array.from(balancesMap, ([id, balance]) => ({
		id,
		balance
	})).filter((person) => Math.abs(person.balance) > 0.01);

	//Sort biggest creditor first, biggest debtor last
	const sortedBalances = [...mainBalances];
	sortedBalances.sort((a, b) => b.balance - a.balance);

	//Adding Payment Until It Hits $0
	const payments = [];

	while (sortedBalances.length > 1) {
		const creditor = sortedBalances[0]; //Highest Creditor
		const debtor = sortedBalances.at(-1); // Highest Debtor

		const paymentAmount = Math.min(creditor.balance, Math.abs(debtor.balance));

		payments.push({
			from: debtor.id,
			to: creditor.id,
			amount: paymentAmount
		});

		//Removes Balances Owed and Collected for After Pushing
		creditor.balance -= paymentAmount;
		debtor.balance += paymentAmount;

		//Remove the creditor once they are fully paid
		if (Math.abs(creditor.balance) < 0.01) {
			sortedBalances.shift();
		}

		//Remove the debtor once they have paid everything
		if (Math.abs(debtor.balance) < 0.01) {
			sortedBalances.pop();
		}
	}

	return payments;
}

function renderSettleUp(balances) {
	const payments = computeSettlements(balances);

	let settleHTML;

	if (payments.length === 0) {
		settleHTML = `<div class="flex flex-col items-center text-center gap-3 py-12 px-6">
										<span class="w-12 h-12 rounded-2xl bg-emerald-50 ring-1 ring-emerald-100 text-emerald-600 flex items-center justify-center" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg></span>
										<p class="text-xl font-bold">Everyone's square</p>
										<p class="text-sm text-slate-500 max-w-xs">
											All balances are $0.00. Nothing left to settle for this trip.
										</p>
									</div>`;
	} else {
		settleHTML = payments
			.map((payment) => {
				const fromName =
					stateObj.members.find((person) => payment.from === person.id)?.name ??
					'Unknown';
				const toName =
					stateObj.members.find((person) => payment.to === person.id)?.name ??
					'Unknown';

				return `<div class="grid grid-cols-[1fr_32px_1fr_auto] gap-3 items-center px-5 py-4 border-t border-slate-100 first:border-t-0 hover:bg-white/40 transition-colors">
					<span class="flex items-center gap-2 min-w-0">
						<span class="shrink-0 w-8 h-8 rounded-full ${avatarClass(payment.from)} text-white flex items-center justify-center font-semibold">${escapeHTML(fromName.charAt(0))}</span>
						<span class="truncate">${escapeHTML(fromName)}</span>
					</span>
					<span class="text-center text-indigo-600" aria-hidden="true">→</span>
					<span class="flex items-center gap-2 min-w-0">
						<span class="shrink-0 w-8 h-8 rounded-full ${avatarClass(payment.to)} text-white flex items-center justify-center font-semibold">${escapeHTML(toName.charAt(0))}</span>
						<span class="truncate">${escapeHTML(toName)}</span>
					</span>
					<span class="text-right font-bold text-xl tabular-nums">${formatMoney(payment.amount)}</span>
				</div>`;
			})
			.join('');
	}

	elements.settleUpList.innerHTML = settleHTML;

	const paymentCount = payments.length;
	const moneyMoved = payments.reduce((acc, payment) => {
		return acc + payment.amount;
	}, 0);
	const introText =
		paymentCount === 0
			? 'Everyone is square. Nothing to settle.'
			: `${paymentCount} ${pluralize(paymentCount, 'payment clears', 'payments clear')} the trip. The largest creditor is matched with the largest debtor, repeatedly, until everyone is square.`;

	elements.settleUpPaymentCount.textContent = paymentCount;
	elements.settleUpMoneyMoved.textContent = formatMoney(moneyMoved);
	elements.settleUpIntro.textContent = introText;
}

/* ==================== TRIP-8: FILTERS ==================== */

function renderFilterSummary(visibleExpenses) {
	const visibleCount = visibleExpenses.length;
	const totalCount = stateObj.expenses.length;
	const shownTotal = visibleExpenses.reduce(
		(sum, expense) => sum + expense.amount,
		0
	);

	elements.expenseFilterSummary.textContent = `${visibleCount} of ${totalCount} expenses · ${formatMoney(shownTotal)} shown`;

	const expenseLabels = [];

	if (stateObj.filters.personId !== 'all') {
		expenseLabels.push(
			stateObj.members.find((person) => stateObj.filters.personId === person.id)
				?.name || 'Unknown'
		);
	}

	if (stateObj.filters.category !== 'all') {
		expenseLabels.push(initialCapString(stateObj.filters.category));
	}

	if (expenseLabels.length === 0) {
		elements.expenseActiveFilterChips.classList.add('hidden');
	} else {
		elements.expenseActiveFilterChips.classList.remove('hidden');
		elements.expenseActiveFilterChips.textContent = `${expenseLabels.join(' · ')}`;
	}
}

function populateFilterDropdowns() {
	const allSelectOption = `<option value="all">Person: All</option>`;

	const filterDropdowns = stateObj.members
		.map(
			(person) =>
				`<option value="${person.id}">${escapeHTML(person.name)}</option>`
		)
		.join('');

	const allOptions = allSelectOption.concat(filterDropdowns);
	elements.expensesPersonFilterSelect.innerHTML = allOptions;
	elements.expensesPersonFilterSelect.value = stateObj.filters.personId;
}

function handleFilterChange() {
	stateObj.filters.personId = elements.expensesPersonFilterSelect.value;
	stateObj.filters.category = elements.expensesCategoryFilterSelect.value;
	stateObj.filters.sortBy = elements.expensesSortSelect.value;
	stateObj.filters.search = elements.expensesSearchInput.value
		.trim()
		.toLowerCase();

	renderExpenseList();
}

function clearFilters() {
	stateObj.filters.personId = 'all';
	stateObj.filters.category = 'all';
	stateObj.filters.sortBy = 'date-desc';
	stateObj.filters.search = '';
	elements.expensesPersonFilterSelect.value = stateObj.filters.personId;
	elements.expensesCategoryFilterSelect.value = stateObj.filters.category;
	elements.expensesSortSelect.value = stateObj.filters.sortBy;
	elements.expensesSearchInput.value = '';
	renderExpenseList();
}

/* ==================== TRIP-9: SUMMARY DASHBOARD ==================== */

function computeSummary() {
	const total = stateObj.expenses.reduce(
		(sum, expense) => sum + expense.amount,
		0
	);
	const average =
		stateObj.expenses.length === 0 ? 0 : total / stateObj.expenses.length;
	const perHead =
		stateObj.members.length === 0 ? 0 : total / stateObj.members.length;

	const paidByPerson = stateObj.expenses.reduce((acc, expense) => {
		acc[expense.paidBy] = (acc[expense.paidBy] ?? 0) + expense.amount;
		return acc;
	}, {});

	const entries = Object.entries(paidByPerson);

	const topEntry = [...entries].sort((a, b) => b[1] - a[1])[0];
	const topSpenderId = topEntry?.[0] || null;
	const topSpenderName =
		stateObj.members.find((person) => person.id === topSpenderId)?.name ?? '—';
	const topSpenderAmount = topEntry?.[1] ?? 0;
	const topSpenderCount = stateObj.expenses.filter(
		(expense) => expense.paidBy === topSpenderId
	).length;

	const totalPerCategory = stateObj.expenses.reduce((acc, expense) => {
		acc[expense.category] = (acc[expense.category] ?? 0) + expense.amount;
		return acc;
	}, {});

	return {
		total,
		average,
		perHead,
		topSpenderId,
		topSpenderName,
		topSpenderAmount,
		topSpenderCount,
		totalPerCategory,
		paidByPerson
	};
}

function renderSummary() {
	const summaryObject = computeSummary();
	const {
		total,
		average,
		perHead,
		topSpenderName,
		topSpenderAmount,
		topSpenderCount
	} = summaryObject;

	//Stat Cards
	const totalCard = formatMoney(total);
	const averageCard = formatMoney(average);
	const topSpenderCard = topSpenderName;

	elements.summaryTopSpenderDetail.textContent =
		topSpenderCount === 0
			? 'No expenses yet'
			: `${formatMoney(topSpenderAmount)} across ${topSpenderCount} ${pluralize(topSpenderCount, 'expense', 'expenses')}`;
	elements.summaryTotalSpent.textContent = totalCard;
	elements.summaryTopSpender.textContent = topSpenderCard;
	elements.summaryAverageExpense.textContent = averageCard;
	elements.summaryPerHead.textContent = formatMoney(perHead);
	elements.perHeadBadge.textContent = formatMoney(perHead);

	elements.memberCount.textContent = `${stateObj.members.length} ${pluralize(stateObj.members.length, 'person', 'people')}`;
	elements.expenseCount.textContent = `${stateObj.expenses.length} ${pluralize(stateObj.expenses.length, 'expense', 'expenses')}`;
	elements.totalSpent.textContent = totalCard;
	elements.expensesSidebarTotal.textContent = totalCard;
	elements.expensesSidebarMeta.textContent = `${stateObj.expenses.length} ${pluralize(stateObj.expenses.length, 'expense', 'expenses')}, ${stateObj.members.length} ${pluralize(stateObj.members.length, 'person', 'people')}`;

	renderCategoryBars(summaryObject.totalPerCategory, total);
}

function renderCategoryBars(totalPerCategory, total) {
	const entries = Object.entries(totalPerCategory).sort((a, b) => b[1] - a[1]);
	const container = elements.summaryCategoryBreakdown;

	if (entries.length === 0) {
		container.innerHTML =
			'<p class="text-sm text-slate-400">No spending yet.</p>';
		return;
	}

	const rowHTML = entries
		.map(([category, amount], index) => {
			const percent = Math.round((amount / total) * 100);
			const label = initialCapString(category);
			const colorClass =
				CATEGORY_BAR_COLORS[index % CATEGORY_BAR_COLORS.length];

			return `<div data-category="${category}" class="mb-5 last:mb-0">
								<div class="flex justify-between text-sm mb-1.5">
									<span class="font-medium">${escapeHTML(label)}</span>
									<span class="text-slate-500 num">${formatMoney(amount)} · ${percent}%</span>
								</div>
								<div class="h-3 rounded-full bg-slate-900/[0.06]">
									<div class="h-3 rounded-full ${colorClass}" style="width: ${percent}%"></div>
								</div>
						</div>`;
		})
		.join('');

	container.innerHTML = rowHTML;
}

function renderSpendVsShare(balances) {
	if (stateObj.members.length === 0) {
		elements.summarySpendVsShareRows.innerHTML = `<p class="text-sm text-slate-400 py-3">Add people to compare spend and share.</p>`;
		return;
	}

	const paidBy = computeSummary().paidByPerson;
	const ownShare = computeOwnShares();

	const rowObjects = stateObj.members
		.map((member) => {
			return {
				id: member.id,
				name: member.name,
				paid: paidBy[member.id] ?? 0,
				share: ownShare[member.id] ?? 0,
				net: balances.get(member.id) ?? 0
			};
		})
		.sort((a, b) => b.net - a.net);

	const rowHTML = rowObjects
		.map((row) => {
			let netClass;
			let netText;

			if (row.net > 0.005) {
				netText = `+${formatMoney(Math.abs(row.net))}`;
				netClass = 'text-emerald-700';
			} else if (row.net < -0.005) {
				netText = `−${formatMoney(Math.abs(row.net))}`;
				netClass = 'text-red-600';
			} else {
				netText = formatMoney(0);
				netClass = 'text-slate-400';
			}

			return `<div class="grid grid-cols-[1fr_80px_80px_70px] gap-2 py-2.5 border-b border-slate-100 last:border-b-0 text-sm items-center">
					<span class="truncate font-medium">${escapeHTML(row.name)}</span>
					<span class="text-right tabular-nums">${formatMoney(row.paid)}</span>
					<span class="text-right tabular-nums">${formatMoney(row.share)}</span>
					<span class="text-right tabular-nums font-semibold ${netClass}">${netText}</span>
				</div>`;
		})
		.join('');

	elements.summarySpendVsShareRows.innerHTML = rowHTML;
}

/* ==================== TRIP-11: SHARE / EXPORT ==================== */

function buildShareText() {
	const summary = computeSummary();
	const balances = computeBalances();
	const payments = computeSettlements(balances);
	const memberCount = stateObj.members.length;
	const expenseCount = stateObj.expenses.length;

	const lines = [];

	//Header Lines
	lines.push(
		`${stateObj.tripName || 'Untitled Trip'} — ${expenseCount} ${pluralize(expenseCount, 'expense', 'expenses')}, ${memberCount} ${pluralize(memberCount, 'person', 'people')}`
	);

	lines.push(
		`Total ${formatMoney(summary.total)} · ${formatMoney(summary.perHead)} per head`
	);
	lines.push(``);

	lines.push('PAID');

	stateObj.members
		.map((member) => ({
			memberName: member.name,
			paid: summary.paidByPerson[member.id] ?? 0
		}))
		.sort((a, b) => b.paid - a.paid)
		.forEach(({ memberName, paid }) =>
			lines.push(`  ${memberName} ${formatMoney(paid)}`)
		);

	lines.push('');

	lines.push('SETTLE UP');

	if (payments.length === 0) {
		lines.push('  Everyone is square.');
	} else {
		payments.forEach((payment) => {
			//Finding Names based on the IDs in the payment array
			const fromName =
				stateObj.members.find((member) => member.id === payment.from)?.name ??
				'Unknown';
			const toName =
				stateObj.members.find((member) => member.id === payment.to)?.name ??
				'Unknown';
			lines.push(`  ${fromName} → ${toName} ${formatMoney(payment.amount)}`);
		});
	}

	return lines.join('\n');
}

function renderSharePreview() {
	elements.shareSummaryText.textContent = buildShareText();
}

async function handleCopySummary() {
	elements.shareCopiedBadge.classList.add('hidden');
	elements.shareFallbackWarning.classList.add('hidden');

	const text = buildShareText();

	if (!navigator.clipboard) {
		elements.shareFallbackWarning.classList.remove('hidden');
		return;
	}
	try {
		await navigator.clipboard.writeText(text);
		elements.shareCopiedBadge.classList.remove('hidden');
		clearTimeout(copiedTimer);
		copiedTimer = setTimeout(() => {
			elements.shareCopiedBadge.classList.add('hidden');
		}, 2000);
	} catch (error) {
		// Clipboard access can be denied or unavailable in restricted contexts; show the existing fallback instead.
		elements.shareFallbackWarning.classList.remove('hidden');
	}
}

/* ==================== RENDER ORCHESTRATION ==================== */

function renderAll() {
	renderMemberChips();
	populatePayerDropdown();
	populateSplitCheckboxes();
	populateFilterDropdowns();
	renderExpenseList();

	const balances = computeBalances();
	renderBalances(balances);
	renderSettleUp(balances);
	renderSummary();
	renderSpendVsShare(balances);
	renderSharePreview();
	renderBalanceCards(balances);
}

/* ==================== EVENT HANDLERS ==================== */

function handleAddPerson() {
	const rawText = elements.setupMemberName.value;

	if (!rawText.trim()) return;

	addPerson(rawText.trim());
	elements.setupMemberName.value = '';
	elements.setupMemberName.focus();
}

function handleMemberNameKey(event) {
	if (event.key !== 'Enter') return;
	handleAddPerson();
}

function handleTripNameInput() {
	const typedTripName = elements.tripName.value.trim();
	stateObj.tripName = !typedTripName ? 'My Trip' : typedTripName;
	elements.tripNameBadge.textContent = stateObj.tripName;
	renderSharePreview();
}

function handleSplitTypeChange() {
	syncSplitUI();
}

function handleExpenseFormSubmit(event) {
	const amountText = elements.expenseAmount.value;
	const splitType = elements.splitCustomRadio.checked ? 'custom' : 'equal';
	const splitBetween = getCheckedSplitPersonIds();
	const customAmounts =
		splitType === 'custom' ? getCustomAmounts(splitBetween) : null;
	const payer = elements.expensePayer.value;
	const category = elements.expenseCategory.value;
	const expenseName = elements.expenseDescription.value.trim();

	const problems = validateExpenseForm({
		amountText,
		splitType,
		splitBetween,
		customAmounts
	});

	if (problems.length > 0) {
		showFormErrors(problems);
		return;
	}

	clearFormErrors();

	const amountValue = parseAmount(amountText);
	//New Expense Object Properties

	const newExpense = buildExpense({
		description: expenseName,
		amount: amountValue,
		paidBy: payer,
		splitType: splitType,
		splitBetween: splitBetween,
		customAmounts: customAmounts,
		category: category || undefined
	});

	//Pushing New Expense and Clearing Form Fields
	if (stateObj.editingId) {
		const original = stateObj.expenses.find(
			(expense) => expense.id === stateObj.editingId
		);
		const updated = {
			...newExpense,
			id: original.id,
			createdAt: original.createdAt
		};
		stateObj.expenses = stateObj.expenses.map((expense) => {
			if (expense.id === stateObj.editingId) {
				return updated;
			} else {
				return expense;
			}
		});
	} else {
		stateObj.expenses = [...stateObj.expenses, newExpense];
	}

	//Remember which row to highlight before the form resets editingId
	const savedId = stateObj.editingId ?? newExpense.id;

	resetExpenseForm();
	renderAll();

	//Smoother flow: jump to the list and briefly highlight the saved row
	if (typeof showScreen === 'function') showScreen('screen-03');
	flashExpenseRow(savedId);
}

function handleMemberListClick(event) {
	const deleteButton = event.target.closest('.remove-person-button');

	if (!deleteButton) {
		return;
	}

	const chip = deleteButton.closest('[data-person]');
	const personId = chip.dataset.person;
	removePerson(personId);
}

function handleExpenseRowClick(event) {
	//Looking for Clear Button within Row
	const clearButton = event.target.closest('.clear-filters-btn');

	if (clearButton) {
		clearFilters();
		return;
	}
	//Looking for Editing Button within Row
	const editButton = event.target.closest('.edit-expense-btn');
	if (editButton) {
		startEditingExpense(editButton.dataset.expenseId);
		return;
	}

	//Looking for Delete Button within Row
	const deleteButton = event.target.closest('.delete-expense-btn');
	if (!deleteButton) return;

	const expenseId = deleteButton.dataset.expenseId;
	deleteExpense(expenseId);
}

function handleClearFiltersClick(event) {
	event.preventDefault();
	clearFilters();
}

function handleGlobalKeydown(event) {
	if (event.key !== 'Escape') return;
	if (stateObj.editingId === null) return;
	cancelEditingExpense();
}

/* ==================== HELPER FUNCTIONS ==================== */

function normalizeName(raw) {
	return raw.trim().toLowerCase();
}

function displayName(raw) {
	const trimmedName = raw.trim();
	return trimmedName[0].toUpperCase() + trimmedName.slice(1).toLowerCase();
}

function showMemberWarning(message) {
	elements.setupMemberWarningText.textContent = message;
	elements.setupMemberWarning.classList.remove('hidden');
}

function hideMemberWarning() {
	elements.setupMemberWarning.classList.add('hidden');
}

function initialCapString(name) {
	if (!name) return '';
	return name
		.toLowerCase()
		.split(' ')
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(' ');
}

function formatMoney(amount) {
	const safeAmount = Math.abs(amount) < 0.005 ? 0 : amount;
	return safeAmount.toLocaleString('en-us', {
		style: 'currency',
		currency: 'USD'
	});
}

//TRIP-10: Escape user text before it goes into innerHTML
//& must be replaced first, or it would re-escape the &lt; etc. made below
function escapeHTML(text) {
	return String(text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

//Same person = same avatar colour on every screen
function avatarClass(personId) {
	const index = stateObj.members.findIndex((person) => person.id === personId);
	return index === -1
		? 'bg-slate-400'
		: AVATAR_COLORS[index % AVATAR_COLORS.length];
}

function categoryPillClass(category) {
	return CATEGORY_PILL_CLASSES[category] ?? CATEGORY_PILL_CLASSES.general;
}

//Briefly tint a row so the user can see what just changed
function flashExpenseRow(expenseId) {
	const row = elements.expensesRows.querySelector(
		`div[data-expense-id="${expenseId}"]`
	);
	if (!row) return;
	row.classList.add('bg-indigo-50');
	setTimeout(() => row.classList.remove('bg-indigo-50'), 1200);
}

function pluralize(count, singular, plural) {
	return count === 1 ? `${singular}` : `${plural}`;
}

function parseAmount(rawText) {
	const cleanedText = rawText.trim();

	if (cleanedText === '') {
		return Number.NaN;
	}

	const parsedAmount = Number(cleanedText);

	if (!Number.isFinite(parsedAmount)) {
		return Number.NaN;
	}

	const roundedAmount = Number(parsedAmount.toFixed(2));

	if (roundedAmount <= 0) {
		return Number.NaN;
	}

	return roundedAmount;
}

function checkElements() {
	const missing = [];

	Object.entries(elements).forEach(([key, value]) => {
		if (value === null) {
			missing.push(key);
		}
	});

	if (missing.length > 0) {
		console.error('Missing Elements:', missing.join(', '));
	}

	return missing;
}

function clearFormErrors() {
	elements.expenseAmountError.classList.add('hidden');
	elements.expenseShortfallRow.classList.add('hidden');
	elements.expenseProblemsLabel.classList.add('hidden');
}

function showFormErrors(problems) {
	clearFormErrors();

	const customProblem = problems.find((problem) => problem.field === 'custom');
	const amountProblem = problems.some((problem) => problem.field === 'amount');

	if (amountProblem) {
		elements.expenseAmountError.classList.remove('hidden');
	}

	if (customProblem) {
		elements.expenseShortfallAmount.textContent = customProblem.message;
		elements.expenseShortfallRow.classList.remove('hidden');
	}

	elements.expenseProblemsText.textContent = `${problems.length} ${pluralize(problems.length, 'problem', 'problems')} to fix`;

	elements.expenseProblemsLabel.classList.remove('hidden');
}

function buildExpense({
	description,
	amount,
	paidBy,
	splitBetween,
	splitType,
	customAmounts,
	category = 'general'
}) {
	return {
		id: crypto.randomUUID(),
		createdAt: Date.now(),
		description: description,
		amount: amount,
		paidBy: paidBy,
		category: category,
		splitType: splitType,
		splitBetween: splitBetween,
		customAmounts: customAmounts
	};
}

function resetExpenseForm() {
	elements.expenseDescription.value = '';
	elements.expenseCategory.value = 'general';
	elements.expenseAmount.value = '';
	elements.splitEqualRadio.checked = true;
	stateObj.editingId = null;
	elements.addExpenseHeading.textContent = 'Add expense';
	elements.addExpenseButton.textContent = 'Save expense';
	clearFormErrors();
	syncSplitUI();
}

function syncSplitUI() {
	const isCustom = elements.splitCustomRadio.checked;
	const amountInputs = elements.addExpenseSplitRows.querySelectorAll(
		'.split-person-amount'
	);

	amountInputs.forEach((input) => {
		const personId = input.dataset.personId;
		const checkbox = elements.addExpenseSplitRows.querySelector(
			`.split-person-checkbox[data-person-id="${personId}"]`
		);
		input.disabled = !isCustom || !checkbox.checked;
	});
	updateSplitPreview();
}

function updateSplitPreview() {
	const shareCells = elements.addExpenseSplitRows.querySelectorAll(
		'.split-person-share'
	);
	shareCells.forEach((cell) => {
		cell.textContent = '—';
	});

	//Getting Totals and IDs
	const total = parseAmount(elements.expenseAmount.value);
	const checkedIds = getCheckedSplitPersonIds();
	if (Number.isNaN(total) || checkedIds.length === 0) {
		elements.expenseShortfallRow.classList.add('hidden');
		return;
	}

	const isCustom = elements.splitCustomRadio.checked;

	//Equal Share Branch Logic
	if (!isCustom) {
		const share = splitCalculator.getShares({
			amount: total,
			splitBetween: checkedIds,
			paidBy: elements.expensePayer.value,
			splitType: 'equal'
		});

		checkedIds.forEach((id) => {
			const cell = elements.addExpenseSplitRows.querySelector(
				`.split-person-share[data-person-id="${id}"]`
			);
			cell.textContent = formatMoney(share[id]);
		});

		elements.expenseShortfallRow.classList.add('hidden');
		return;
	}

	//Custom Share Branch Logic
	if (isCustom) {
		const amounts = getCustomAmounts(checkedIds);
		checkedIds.forEach((id) => {
			const cell = elements.addExpenseSplitRows.querySelector(
				`.split-person-share[data-person-id="${id}"]`
			);
			cell.textContent = formatMoney(amounts[id]);
		});

		const sum = Object.values(amounts).reduce((acc, sum) => sum + acc, 0);
		const difference = total - sum;

		if (Math.abs(difference) < 0.01) {
			elements.expenseShortfallRow.classList.add('hidden');
		} else {
			const word = difference > 0 ? 'short' : 'over';
			elements.expenseShortfallAmount.textContent = `${formatMoney(sum)} of ${formatMoney(total)}, ${formatMoney(Math.abs(difference))} ${word}`;
			elements.expenseShortfallRow.classList.remove('hidden');
		}
	}
}

function computeOwnShares() {
	//Creating Empty Object from Members and Setting to 0
	const memberShares = Object.fromEntries(
		stateObj.members.map((member) => [member.id, 0])
	);

	//Looping Over Expenses to Total Up MemberShares
	stateObj.expenses.forEach((expense) => {
		//Getting Shares from Expenses
		const expenseShares = splitCalculator.getShares(expense);

		//Looping through Each Expense to Add
		expense.splitBetween.forEach(
			(personId) => (memberShares[personId] += expenseShares[personId] ?? 0)
		);
	});
	return memberShares;
}

function countExpensesFor(personId) {
	const expenseCount = stateObj.expenses.filter(
		(expense) =>
			expense.paidBy === personId || expense.splitBetween.includes(personId)
	).length;

	return expenseCount;
}

/* ==================== EVENT WIRING ==================== */
function init() {
	checkElements();
	wireEvents();
	elements.tripName.value = stateObj.tripName;
	elements.tripNameBadge.textContent = stateObj.tripName;
	renderAll();
}

document.addEventListener('DOMContentLoaded', init);

//Event Listeners for Setting Up Expenses and Trip
function wireSetupEvents() {
	//Adding a Person
	elements.addPersonButton.addEventListener('click', handleAddPerson);

	//Adding Person Name and Trip Name
	elements.setupMemberName.addEventListener('keydown', handleMemberNameKey);
	elements.tripName.addEventListener('input', handleTripNameInput);

	//Removing a person (delegated to the chip list)
	elements.memberListContainer.addEventListener('click', handleMemberListClick);
}

function wireExpenseFormEvents() {
	//Adding Expenses
	elements.addExpenseButton.addEventListener('click', handleExpenseFormSubmit);

	//Event Listeners for Custom and Equal Splits
	elements.splitEqualRadio.addEventListener('change', handleSplitTypeChange);
	elements.splitCustomRadio.addEventListener('change', handleSplitTypeChange);
	elements.addExpenseCancelButton.addEventListener(
		'click',
		cancelEditingExpense
	);

	elements.addExpenseSplitRows.addEventListener('change', syncSplitUI);
	elements.expenseAmount.addEventListener('input', updateSplitPreview);
	elements.expensePayer.addEventListener('change', updateSplitPreview);
	elements.addExpenseSplitRows.addEventListener('input', updateSplitPreview);
}

//Event Listeners for List Events
function wireExpenseListEvents() {
	// Edit, delete and clear-filters buttons (delegated)
	elements.expensesRows.addEventListener('click', handleExpenseRowClick);
}

//Event Listeners for Filter Events
function wireFilterEvents() {
	//Filter Buttons Event Handlers
	elements.expensesPersonFilterSelect.addEventListener(
		'change',
		handleFilterChange
	);
	elements.expensesCategoryFilterSelect.addEventListener(
		'change',
		handleFilterChange
	);
	elements.expensesSortSelect.addEventListener('change', handleFilterChange);
	elements.clearFilterButton.addEventListener('click', handleClearFiltersClick);
	elements.expensesSearchInput.addEventListener('input', handleFilterChange);
}

function wireShareEvents() {
	elements.shareCopyButton.addEventListener('click', handleCopySummary);
}

function wireKeyboardEvents() {
	document.addEventListener('keydown', handleGlobalKeydown);
}

function wireEvents() {
	wireSetupEvents();
	wireExpenseFormEvents();
	wireExpenseListEvents();
	wireFilterEvents();
	wireShareEvents();
	wireKeyboardEvents();
}
