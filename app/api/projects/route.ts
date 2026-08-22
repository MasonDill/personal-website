import { NextResponse } from 'next/server'
import { Octokit } from 'octokit'

interface GitHubRepo {
  name: string
  description: string | null
  html_url: string
  stargazers_count: number
  forks_count: number
  language: string | null
  // Both are real fields on the repo, carried through so the 1994 era's
  // details view can fill a Size and a Modified column with something true.
  size: number
  updated_at: string | null
}

export const dynamic = 'force-dynamic'

const PER_PAGE = 30

export async function GET(req: Request) {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })
  const { searchParams } = new URL(req.url)
  const rawPage = searchParams.get('page') ?? '1'
  const page = Number(rawPage)

  if (!Number.isSafeInteger(page) || page < 1 || page > 100) {
    return NextResponse.json({ error: 'Invalid page' }, { status: 400 })
  }

  try {
    const response = await octokit.request('GET /user/repos', {
      sort: 'updated',
      page,
      per_page: PER_PAGE,
      visibility: 'public',
    })

    const repositories = response.data.map((repo: GitHubRepo) => ({
      name: repo.name,
      description: repo.description || '',
      html_url: repo.html_url,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      language: repo.language,
      size: repo.size,
      updated_at: repo.updated_at,
    }))

    return NextResponse.json({
      repositories,
      hasMore: repositories.length === PER_PAGE,
    })
  } catch (error) {
    console.error('Error fetching repositories:', error)
    return NextResponse.json({ error: 'Failed to fetch repositories' }, { status: 500 })
  }
}
