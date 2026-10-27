#!/usr/bin/env node
// Worktree helper — keeps every worktree at <repo-root>/.worktrees/<name>.
// See AGENTS.md §6. Usage: npm run wt -- add <name> [base] | remove <name> [--force] | list
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync } from 'node:fs'
import path from 'node:path'

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
}).trim()

function sh(cmd, args, opts = {}) {
    return execFileSync(cmd, args, {
        cwd: repoRoot,
        stdio: 'inherit',
        ...opts,
    })
}

function branchExists(branch) {
    try {
        execFileSync('git', ['rev-parse', '--verify', '--quiet', branch], {
            cwd: repoRoot,
            stdio: 'pipe',
        })
        return true
    } catch {
        return false
    }
}

function cmdAdd(name, base = 'dev') {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
        console.error(
            `invalid name "${name}" — use short kebab-case, e.g. mdx-hr`
        )
        process.exit(1)
    }
    const target = path.join(repoRoot, '.worktrees', name)
    if (existsSync(target)) {
        console.error(`already exists: .worktrees/${name}`)
        process.exit(1)
    }
    const branch = `feature/${name}`
    if (branchExists(branch)) {
        console.log(`branch ${branch} exists — attaching worktree to it`)
        sh('git', ['worktree', 'add', `.worktrees/${name}`, branch])
    } else {
        sh('git', ['worktree', 'add', '-b', branch, `.worktrees/${name}`, base])
    }

    const envLocal = path.join(repoRoot, '.env.local')
    if (existsSync(envLocal)) {
        cpSync(envLocal, path.join(target, '.env.local'))
        console.log('copied .env.local')
    }
    console.log(`\nready: .worktrees/${name} on ${branch}`)
    console.log(`work in ${target}, then open a PR (${branch} → ${base})`)
}

function cmdRemove(name, force) {
    const target = path.join(repoRoot, '.worktrees', name)
    if (!existsSync(target)) {
        console.error(`no such worktree: .worktrees/${name}`)
        process.exit(1)
    }
    const args = ['worktree', 'remove']
    if (force) args.push('--force')
    args.push(`.worktrees/${name}`)
    sh('git', args)
    sh('git', ['worktree', 'prune'])
    console.log(`removed .worktrees/${name}`)
}

function usage() {
    console.log(`usage:
  npm run wt -- add <name> [base]   create .worktrees/<name> on feature/<name> from base (default dev)
  npm run wt -- remove <name> [--force]
  npm run wt -- list`)
    process.exit(1)
}

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'add' && rest[0]) {
    cmdAdd(rest[0], rest[1] || 'dev')
} else if (cmd === 'remove' && rest[0]) {
    cmdRemove(rest[0], rest.includes('--force'))
} else if (cmd === 'list') {
    sh('git', ['worktree', 'list'])
} else {
    usage()
}
