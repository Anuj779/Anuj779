import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping any existing data, otherwise render will label sample data.')
  process.exit(0)
}
const {username} = JSON.parse(readFileSync('config.json'))
const query = `query($login:String!, $cursor:String){
  user(login:$login){
    followers{totalCount}
    pullRequests{totalCount}
    issues{totalCount}
    contributionsCollection{
      totalCommitContributions
      contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}
    }
    repositories(first:50, after:$cursor, privacy:PUBLIC, ownerAffiliations:[OWNER], isFork:false){
      totalCount pageInfo{hasNextPage endCursor}
      nodes{stargazerCount languages(first:100){edges{size node{name}}}}
    }
  }
}`
const data = {username, stars:0, languages:{}}
let cursor = null
do {
  const res = await fetch('https://api.github.com/graphql',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body: JSON.stringify({query, variables:{login:username,cursor}})
  })
  if(!res.ok) throw Error('GitHub HTTP '+res.status)
  const {data:result,errors} = await res.json()
  if(errors) throw Error(errors.map(e=>e.message).join(', '))
  const u = result.user, repos = u.repositories, c = u.contributionsCollection
  Object.assign(data,{
    followers:u.followers.totalCount, prs:u.pullRequests.totalCount, issues:u.issues.totalCount,
    commits:c.totalCommitContributions, repos:repos.totalCount,
    total:c.contributionCalendar.totalContributions,
    days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
  })
  for(const repo of repos.nodes){
    data.stars += repo.stargazerCount
    for(const {size,node} of repo.languages.edges)
      data.languages[node.name] = (data.languages[node.name] || 0) + size
  }
  cursor = repos.pageInfo.hasNextPage ? repos.pageInfo.endCursor : null
} while(cursor)
mkdirSync('data',{recursive:true})
writeFileSync('data/github.json',JSON.stringify(data,null,2))
