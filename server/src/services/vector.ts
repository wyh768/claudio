// Vector database service using ChromaDB for long-term memory storage
// Stores conversation context, preferences, and listening patterns as embeddings

// ChromaDB client — lazy initialized (chromadb is optional dependency)
let client: any = null
let isInitialized = false

interface MemoryEntry {
  id: string
  text: string
  metadata: Record<string, string>
  timestamp: string
}

const COLLECTION_NAME = 'claudio_memory'

async function getClient() {
  if (client && isInitialized) return client

  try {
    // Dynamic import to handle cases where chromadb is not installed
    // @ts-ignore — chromadb is optional dependency
    const chromadb = await import('chromadb')
    const ChromaClient = chromadb.ChromaClient
    const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000'
    client = new ChromaClient({ path: chromaUrl })
    isInitialized = true
    console.log(`[Vector] ChromaDB client initialized (${chromaUrl})`)
    return client
  } catch (err: any) {
    console.warn('[Vector] ChromaDB not available, using in-memory fallback:', err.message)
    client = null
    isInitialized = false
    return null
  }
}

// In-memory fallback when ChromaDB is not available
const memoryStore: Map<string, MemoryEntry[]> = new Map()

async function getOrCreateCollection(): Promise<any | null> {
  const c = await getClient()
  if (!c) return null

  try {
    let collection: any
    try {
      collection = await c.getCollection({ name: COLLECTION_NAME })
    } catch {
      collection = await c.createCollection({ name: COLLECTION_NAME })
    }
    return collection
  } catch (err: any) {
    console.error('[Vector] Collection error:', err.message)
    return null
  }
}

// Store a memory entry
export async function storeMemory(
  category: string,
  text: string,
  metadata: Record<string, string> = {}
): Promise<boolean> {
  const id = `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const entry: MemoryEntry = {
    id,
    text,
    metadata: { ...metadata, category, timestamp: new Date().toISOString() },
    timestamp: new Date().toISOString(),
  }

  // Always store in memory fallback
  const entries = memoryStore.get(category) || []
  entries.push(entry)
  // Keep last 100 entries per category
  if (entries.length > 100) entries.splice(0, entries.length - 100)
  memoryStore.set(category, entries)

  // Try ChromaDB
  const collection = await getOrCreateCollection()
  if (collection) {
    try {
      await collection.add({
        ids: [id],
        documents: [text],
        metadatas: [{ ...metadata, category, timestamp: entry.timestamp }],
      })
      return true
    } catch (err: any) {
      console.error('[Vector] Store error:', err.message)
    }
  }

  return true // Memory fallback always succeeds
}

// Search for similar memories
export async function searchMemory(
  query: string,
  category?: string,
  nResults: number = 5
): Promise<{ text: string; metadata: Record<string, string>; distance?: number }[]> {
  // Try ChromaDB first
  const collection = await getOrCreateCollection()
  if (collection) {
    try {
      const where = category ? { category } : undefined
      const results = await collection.query({
        queryTexts: [query],
        nResults,
        where,
      })

      if (results.documents && results.documents[0]) {
        return results.documents[0].map((doc: string, i: number) => ({
          text: doc,
          metadata: results.metadatas?.[0]?.[i] || {},
          distance: results.distances?.[0]?.[i],
        }))
      }
    } catch (err: any) {
      console.error('[Vector] Search error:', err.message)
    }
  }

  // Fallback: simple keyword matching in memory store
  const results: { text: string; metadata: Record<string, string>; distance: number }[] = []
  const categories = category ? [category] : Array.from(memoryStore.keys())
  const queryLower = query.toLowerCase()

  for (const cat of categories) {
    const entries = memoryStore.get(cat) || []
    for (const entry of entries) {
      const textLower = entry.text.toLowerCase()
      // Simple keyword overlap scoring
      const queryWords = queryLower.split(/\s+/)
      const matchCount = queryWords.filter(w => textLower.includes(w)).length
      if (matchCount > 0) {
        results.push({
          text: entry.text,
          metadata: entry.metadata,
          distance: 1 - (matchCount / queryWords.length),
        })
      }
    }
  }

  return results
    .sort((a, b) => a.distance - b.distance)
    .slice(0, nResults)
}

// Get recent memories for context building
export function getRecentMemories(category: string, limit: number = 10): MemoryEntry[] {
  const entries = memoryStore.get(category) || []
  return entries.slice(-limit)
}

// Store conversation context
export async function storeConversationContext(
  userMessage: string,
  agentReply: string,
  intent: string,
  scene: string
): Promise<void> {
  await storeMemory('conversation', `User: ${userMessage} | Agent: ${agentReply}`, {
    intent,
    scene,
  })
}

// Store preference observation
export async function storePreferenceObservation(
  observation: string,
  context: string
): Promise<void> {
  await storeMemory('preferences', observation, { context })
}

// Search for relevant conversation history
export async function getRelevantHistory(
  query: string,
  limit: number = 5
): Promise<string[]> {
  const results = await searchMemory(query, 'conversation', limit)
  return results.map(r => r.text)
}

// Get preference context for a given query
export async function getPreferenceContext(
  query: string,
  limit: number = 3
): Promise<string[]> {
  const results = await searchMemory(query, 'preferences', limit)
  return results.map(r => r.text)
}

// Initialize — store initial memories if store is empty
export async function initVectorStore(): Promise<void> {
  const c = await getClient()
  if (!c) {
    console.log('[Vector] Using in-memory fallback for vector storage')
    return
  }
  console.log('[Vector] ChromaDB connected and ready')
}
