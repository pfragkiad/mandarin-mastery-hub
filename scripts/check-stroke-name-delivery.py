"""Run every current stroke-name delivery check from committed inputs.

No downloads or private website archive are needed; normal app dependencies
must be installed for the native radical importer. --verify-raw additionally
requires the original archived sources; --app runs the entire app test suite,
TypeScript and the production build. Every selected command runs, even if an
earlier command fails. The exit code reports failures, never partial success.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-raw', action='store_true', help='Also audit all original local website/reference snapshots.')
    parser.add_argument('--app', action='store_true', help='Also run all app tests, TypeScript and the production build.')
    args = parser.parse_args()
    app_report = ROOT / '.stroke-verification.local/app-tests.json'
    generators = ['review-stroke-name-web-evidence.py', 'review-smaller-stroke-name-groups.py',
                  'gather-longer-stroke-name-review.py', 'import-stroke-name-supplements.py',
                  'build-stroke-name-review-batches.py', 'build-stroke-name-frontend-handover.py']
    commands = [[sys.executable, f'scripts/{name}', '--check',
                 *(['--verify-raw'] if args.verify_raw and i < 4 else [])]
                for i, name in enumerate(generators)]
    commands.append(['node', 'scripts/run-radical-strokes.mjs', '--check'])
    commands.append(['node', 'scripts/audit-radical-variants.mjs', '--check',
                     *(['--verify-raw'] if args.verify_raw else [])])
    commands.append([sys.executable, 'scripts/import-component-stroke-supplements.py', '--check',
                     *(['--verify-raw'] if args.verify_raw else [])])
    commands.append(['node', 'scripts/audit-component-stroke-names.mjs', '--check'])
    commands.append([sys.executable, 'scripts/build-finder-medians.py', '--check'])
    commands += [[sys.executable, f'scripts/{name}'] for name in
                 ['import-stroke-name-supplements.test.py', 'stroke-name-web-review.test.py',
                  'stroke-name-smaller-groups.test.py', 'longer-stroke-name-review.test.py',
                  'import-component-stroke-supplements.test.py']]
    commands += [['node', '--test', 'scripts/stroke-name-review-batches.test.mjs',
                  'scripts/longer-stroke-name-viewer.test.mjs', 'scripts/radical-stroke-review.test.mjs']]
    if args.app:
        app_report.parent.mkdir(exist_ok=True)
        app_report.unlink(missing_ok=True)
        # JSDOM owns browser storage in tests. Disable Node's competing native
        # web storage rather than adding an application storage shim.
        commands += [['node', '--no-experimental-webstorage', 'node_modules/vitest/vitest.mjs', 'run', '--maxWorkers=4',
                      '--reporter=json', '--outputFile=.stroke-verification.local/app-tests.json'],
                     ['node', 'node_modules/typescript/bin/tsc', '--noEmit', '--pretty', 'false'],
                     ['node', 'node_modules/vite/bin/vite.js', 'build']]
    results = []
    for command in commands:
        print(f"\nRUN {' '.join(command)}", flush=True)
        environment = os.environ.copy()
        if 'node_modules/vitest/vitest.mjs' in command:
            # Vitest's worker processes need this too; execArgv alone is not
            # forwarded to every worker pool on newer Node versions.
            environment['NODE_OPTIONS'] = environment.get('NODE_OPTIONS', '') + ' --no-experimental-webstorage'
        try:
            result = subprocess.run(command, cwd=ROOT, capture_output=True, env=environment)
            exit_code = result.returncode
        except OSError as error:
            print(str(error).encode('ascii', errors='backslashreplace').decode())
            exit_code = 127
            result = None
        if result and exit_code:
            for output in (result.stdout, result.stderr):
                # Keep diagnostics printable in a non-UTF-8 Windows console.
                print(output.decode('utf-8', errors='replace').encode('ascii', errors='backslashreplace').decode())
        elif result and 'node_modules/vitest/vitest.mjs' in command:
            for line in result.stdout.decode('utf-8', errors='replace').splitlines():
                if line.strip().startswith(('Test Files', 'Tests', 'Duration')):
                    print(line.encode('ascii', errors='backslashreplace').decode())
        row = {'command': command, 'exitCode': exit_code}
        if 'node_modules/vitest/vitest.mjs' in command:
            if app_report.is_file():
                try:
                    tests = json.loads(app_report.read_text(encoding='utf-8'))
                    row['appTests'] = {key: tests[key] for key in ['numTotalTests', 'numPassedTests', 'numFailedTests', 'numPendingTests']}
                    row['appTests']['files'] = len(tests['testResults'])
                    # A crashed worker can leave assertions unfinished without
                    # including them in Vitest's top-level pending-test count.
                    accounted = sum(tests[key] for key in ['numPassedTests', 'numFailedTests', 'numPendingTests']) + tests.get('numTodoTests', 0)
                    row['appTests']['unaccountedTests'] = max(0, tests['numTotalTests'] - accounted)
                    print(json.dumps(row['appTests']), flush=True)
                    if not tests['success'] or row['appTests']['unaccountedTests']:
                        row['exitCode'] = exit_code = exit_code or 1
                except (OSError, ValueError, KeyError) as error:
                    print(f'FAIL: invalid app test result: {error}', flush=True)
                    row['exitCode'] = exit_code = exit_code or 1
            elif exit_code == 0:
                print('FAIL: app test result file was not created', flush=True)
                row['exitCode'] = exit_code = 1
        results.append(row)
        print('PASS' if exit_code == 0 else 'FAIL', flush=True)
    print(json.dumps({'evidence': 'original snapshots plus committed extracts' if args.verify_raw else 'committed extracts; raw snapshots not revalidated',
                      'checks': results, 'passed': sum(row['exitCode'] == 0 for row in results),
                      'failed': sum(row['exitCode'] != 0 for row in results)}, indent=2))
    return int(any(row['exitCode'] != 0 for row in results))


if __name__ == '__main__':
    sys.exit(main())
