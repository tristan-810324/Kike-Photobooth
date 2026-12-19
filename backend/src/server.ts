import { app } from './app.js'
import { config } from './config.js'
import { startTrashJob } from './jobs/purgeTrash.js'

app.listen(config.port, () => {
  console.log(`Backend running at http://localhost:${config.port}`)
})

startTrashJob()
