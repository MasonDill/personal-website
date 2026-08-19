import { NextResponse } from 'next/server'
import { Octokit } from 'octokit'
import githubConfig from '@/config/github.json'

interface GitHubRepo {
  name: string
  description: string | null
  html_url: string
  stargazers_count: number
  forks_count: number
  language: string | null
}

export const dynamic = 'force-dynamic'

const PER_PAGE = 30

const octokit = new Octokit({ auth: githubConfig.auth_token })

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const page = Number(searchParams.get('page')) || 1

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
