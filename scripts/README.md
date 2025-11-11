# VibeMan Scripts

This directory contains utility scripts for development and testing.

## run_with_timeout.sh

A robust timeout wrapper for shell commands that prevents hanging operations.

### Usage

```bash
./scripts/run_with_timeout.sh <seconds> -- <command...>
```

### Examples

```bash
# Timeout after 15 seconds
./scripts/run_with_timeout.sh 15 -- curl -s --max-time 5 http://localhost:5173/login

# Timeout after 10 seconds for a longer command
./scripts/run_with_timeout.sh 10 -- bash -lc 'sleep 5 && echo "Done"'

# Use in test scripts
STATUS=$(./scripts/run_with_timeout.sh 10 -- curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$URL")
```

### Exit Codes

- `0-123`: Child process exit code (command completed within timeout)
- `124`: Timeout reached (command was killed)

### Features

- **Process isolation**: Runs command in background process group
- **Graceful shutdown**: Sends SIGTERM first, then SIGKILL if needed
- **Comprehensive logging**: Captures stdout/stderr to timestamped log files
- **Cross-platform**: Works on macOS, Linux, and other Unix-like systems

### Log Files

All command output is captured to `logs/run_with_timeout-<timestamp>.log`:
- Command execution details
- Stdout and stderr from the child process
- Timeout notifications and process kills

### Integration in Test Scripts

The timeout helper is integrated into all test scripts:
- `test-validation.sh` - Main validation suite
- `test-oauth-5173.sh` - OAuth flow tests
- `test-oauth-flow.sh` - Complete authentication tests

This ensures no hanging curl commands or network operations block CI/CD pipelines.

## Directory Structure

```
scripts/
├── run_with_timeout.sh    # Main timeout utility
└── README.md              # This documentation

logs/                      # Generated during execution
└── run_with_timeout-*.log # Timestamped log files
```

## Best Practices

1. **Network Operations**: Always use `--max-time` in curl commands alongside the timeout wrapper
2. **Reasonable Timeouts**: Set timeouts based on expected operation duration plus buffer
3. **Log Monitoring**: Check `logs/` directory for detailed execution logs
4. **Error Handling**: Check exit code 124 for timeout conditions in scripts

## Troubleshooting

### Command Still Hanging
- Check if the command spawns child processes that don't respect SIGTERM
- Increase timeout duration if operation legitimately needs more time
- Verify network connectivity for external commands

### Permission Denied
```bash
chmod +x scripts/run_with_timeout.sh
```

### Logs Not Created
- Ensure `logs/` directory is writable
- Check disk space availability
- Verify script has permission to create files
