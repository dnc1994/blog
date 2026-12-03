export interface BuildingAgentsResource {
  id: string
  name: string
  description: string
  url: string
}

export const resources: BuildingAgentsResource[] = [
  {
    id: 'building-always-on-agents',
    name: 'Building Always-On Agents',
    description: 'William Hu at Anthropic, from first principles: an agent that runs indefinitely is the ordinary agent loop plus five primitives around it, an event inbox, timers, memory, permissions, and an outbox.',
    url: 'https://claude.com/resources/articles/building-always-on-agents',
  },
]
