import { onMounted, onUnmounted } from 'vue'
import { createEchoClient } from '../services/echo'
import { getStoredToken } from './useApi'

export function useVisitorsRealtime({ onNewVisitor, onNotify })
{
    let echoInstance = null

    const connect = () =>
    {
        const token = getStoredToken()
        if(!token)
            return

        echoInstance = createEchoClient(token)

        echoInstance.private('visitors.admin').listen('.visitor.registered', (payload) =>
        {
            const visitor = payload?.visitor ?? payload
            if(!visitor)
                return

            if(typeof onNewVisitor === 'function')
                onNewVisitor(visitor)

            if(typeof onNotify === 'function')
                onNotify(visitor)
        })
    }

    const disconnect = () =>
    {
        if(echoInstance)
        {
            echoInstance.leave('visitors.admin')
            echoInstance.disconnect()
            echoInstance = null
        }
    }

    onMounted(connect)
    onUnmounted(disconnect)

    return {
        connect,
        disconnect,
    }
}