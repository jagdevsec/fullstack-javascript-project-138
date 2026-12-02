install:
	npm install

lint:
	npx oxlint

format:
	npx oxfmt

format-check:
	npx oxfmt --check

test:
	npm test

test-coverage:
	npm run test:coverage

.PHONY: install lint format format-check test test-coverage
