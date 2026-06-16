import { useEffect } from 'react';
import { useSocketContext } from '../context/SocketContext.jsx';

// Subscribe to a socket event for the component lifetime.
export const useSocketEvent = (event, handler, deps = []) => {
  const { socket } = useSocketContext();
  useEffect(() => {
    if (!socket || !event) return;
    socket.on(event, handler);
    return () => socket.off(event, handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, event, ...deps]);
};

// Join/leave a room for the component lifetime.
export const useRoom = (room) => {
  const { socket } = useSocketContext();
  useEffect(() => {
    if (!socket || !room) return;
    socket.emit('join-room', room);
    return () => socket.emit('leave-room', room);
  }, [socket, room]);
};

const useSocket = () => useSocketContext();
export default useSocket;
