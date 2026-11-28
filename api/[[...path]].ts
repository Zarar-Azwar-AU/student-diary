import { handleNode, type NodeApiRequest, type NodeApiResponse } from '../server/node-api'

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '3mb',
    },
  },
}

export default function handler(req: NodeApiRequest, res: NodeApiResponse): Promise<void> {
  return handleNode(req, res)
}
