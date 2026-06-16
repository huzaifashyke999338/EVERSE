import { useDraggable } from '@dnd-kit/core';
import { Avatar } from '../ui.jsx';

// A draggable team chip used in the bracket editor's team pool.
const DraggableTeam = ({ team }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `team-${team._id}`,
    data: { team },
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`flex cursor-grab items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm active:cursor-grabbing ${
        isDragging ? 'opacity-50 shadow-glow' : ''
      }`}
    >
      <Avatar src={team.logo} name={team.name} size={22} />
      <span className="truncate text-gray-200">{team.name}</span>
      <span className="ml-auto text-xs text-gray-500">{team.elo}</span>
    </div>
  );
};

export default DraggableTeam;
