.PHONY: build test demo grafico serve assets check clean
build:
	./bin/ara1809 --version
test:
	node --test tests/*.test.ts
demo:
	./bin/ara1809 demo
grafico:
	./bin/ara1809 grafico assets/grafico.svg
serve:
	./bin/ara1809 serve
assets:
	python3 tools/make_assets.py
check: test
	./bin/ara1809 grafico /tmp/ara1809-grafico-check.svg
	diff assets/grafico.svg /tmp/ara1809-grafico-check.svg
	./bin/ara1809 demo > /dev/null
	./bin/ara1809 plan exemplo/rota.json > /dev/null
clean:
	rm -rf node_modules dist __pycache__ tools/__pycache__
