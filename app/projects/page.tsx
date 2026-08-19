'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ExternalLink, Star, GitFork } from 'lucide-react'

interface Repository {
  name: string
  description?: string
  html_url: string
  stargazers_count: number
  forks_count: number
  language: string
}

export default function Projects() {
  const [repos, setRepos] = useState<Repository[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const fetchRepos = async (pageNumber: number) => {
    try {
      const response = await fetch(`/api/projects?page=${pageNumber}`)

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const { repositories, hasMore: more } = (await response.json()) as {
        repositories: Repository[]
        hasMore: boolean
      }

      setRepos(prevRepos => [...prevRepos, ...repositories])
      setHasMore(more)
    } catch (error) {
      console.error('Error fetching repositories:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRepos(page)
  }, [page])

  const loadMore = () => {
    setPage(prevPage => prevPage + 1)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 text-center">My Projects</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {repos.map((repo) => (
          <Card key={repo.name} className="flex flex-col">
            <CardHeader>
              <CardTitle className="break-words">{repo.name}</CardTitle>
              <CardDescription>{repo.language}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <p className="text-sm text-muted-foreground">{repo.description}</p>
            </CardContent>
            <CardFooter className="flex flex-wrap justify-between items-center gap-3">
              <div className="flex space-x-4">
                <span className="flex items-center text-sm text-muted-foreground">
                  <Star className="w-4 h-4 mr-1" />
                  {repo.stargazers_count}
                </span>
                <span className="flex items-center text-sm text-muted-foreground">
                  <GitFork className="w-4 h-4 mr-1" />
                  {repo.forks_count}
                </span>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                  View on GitHub
                  <ExternalLink className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-6">
          {Array(3).fill(0).map((_, index) => (
            <Card key={index} className="flex flex-col">
              <CardHeader>
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
              <CardContent className="flex-grow">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-8 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
      {hasMore && !loading && (
        <div className="flex justify-center mt-8">
          <Button onClick={loadMore}>Load More</Button>
        </div>
      )}
    </div>
  )
}