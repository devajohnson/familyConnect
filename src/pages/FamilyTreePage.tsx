import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type NodeTypes,
  Panel
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useFamilyStore } from '../store/familyStore';
import { useTreeStore } from '../store/treeStore';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Avatar } from '../components/ui/Avatar';
import { Card } from '../components/ui/Card';
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  UserPlus,
  GitBranch
} from 'lucide-react';

function FamilyMemberNode({ data }: { data: { profile: { id: string; full_name: string; avatar_url?: string }; isUser?: boolean } }) {
  return (
    <div className={`px-4 py-3 rounded-xl shadow-lg border-2 ${
      data.isUser
        ? 'bg-blue-600 border-blue-400'
        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600'
    }`}>
      <div className="flex items-center gap-3">
        <Avatar
          src={data.profile.avatar_url}
          name={data.profile.full_name}
          size="md"
        />
        <div>
          <p className={`font-semibold text-sm ${
            data.isUser ? 'text-white' : 'text-gray-900 dark:text-white'
          }`}>
            {data.profile.full_name}
          </p>
          {data.isUser && (
            <p className="text-xs text-blue-200">You</p>
          )}
        </div>
      </div>
    </div>
  );
}

const nodeTypes: NodeTypes = {
  familyMember: FamilyMemberNode
};

const EDGE_STYLES: Record<string, { color: string; label: string; animated?: boolean }> = {
  parent: { color: '#3b82f6', label: 'Parent' },
  child: { color: '#10b981', label: 'Child' },
  sibling: { color: '#f59e0b', label: 'Sibling' },
  spouse: { color: '#ec4899', label: 'Spouse', animated: true },
  grandparent: { color: '#6366f1', label: 'Grandparent' },
  grandchild: { color: '#14b8a6', label: 'Grandchild' },
  uncle: { color: '#8b5cf6', label: 'Uncle' },
  aunt: { color: '#8b5cf6', label: 'Aunt' },
  nephew: { color: '#f472b6', label: 'Nephew' },
  niece: { color: '#f472b6', label: 'Niece' },
  cousin: { color: '#06b6d4', label: 'Cousin' },
  father: { color: '#3b82f6', label: 'Father' },
  mother: { color: '#ec4899', label: 'Mother' },
  son: { color: '#10b981', label: 'Son' },
  daughter: { color: '#f472b6', label: 'Daughter' },
  brother: { color: '#f59e0b', label: 'Brother' },
  sister: { color: '#ec4899', label: 'Sister' },
  husband: { color: '#3b82f6', label: 'Husband' },
  wife: { color: '#ec4899', label: 'Wife' }
};

const RELATIONHIP_OPTIONS = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'parent', label: 'Parent' },
  { value: 'son', label: 'Son' },
  { value: 'daughter', label: 'Daughter' },
  { value: 'child', label: 'Child' },
  { value: 'brother', label: 'Brother' },
  { value: 'sister', label: 'Sister' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'husband', label: 'Husband' },
  { value: 'wife', label: 'Wife' },
  { value: 'spouse', label: 'Spouse' },
  { value: 'grandfather', label: 'Grandfather' },
  { value: 'grandmother', label: 'Grandmother' },
  { value: 'grandparent', label: 'Grandparent' },
  { value: 'grandson', label: 'Grandson' },
  { value: 'granddaughter', label: 'Granddaughter' },
  { value: 'grandchild', label: 'Grandchild' },
  { value: 'uncle', label: 'Uncle' },
  { value: 'aunt', label: 'Aunt' },
  { value: 'nephew', label: 'Nephew' },
  { value: 'niece', label: 'Niece' },
  { value: 'cousin', label: 'Cousin' }
];

export function FamilyTreePage() {
  const { currentFamily } = useFamilyStore();
  const { members, relationships, loading, fetchTreeData, addRelationship, deleteRelationship } = useTreeStore();
  const { user } = useAuthStore();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [relatedMember, setRelatedMember] = useState<string>('');
  const [relationshipType, setRelationshipType] = useState<string>('');

  useEffect(() => {
    if (currentFamily?.id) {
      fetchTreeData(currentFamily.id);
    }
  }, [currentFamily?.id, fetchTreeData]);

  const flowNodes = useMemo(() => {
    const centerX = 400;
    const centerY = 200;
    const nodeWidth = 180;
    const nodeHeight = 100;

    if (members.length === 0) return [];

    return members.map((profile, index) => ({
      id: profile.id,
      type: 'familyMember',
      position: {
        x: centerX + (index % 4) * (nodeWidth + 50) - ((Math.min(members.length, 4) - 1) * (nodeWidth + 50)) / 2,
        y: centerY + Math.floor(index / 4) * (nodeHeight + 80)
      },
      data: {
        profile,
        isUser: profile.id === user?.id
      }
    }));
  }, [members, user?.id]);

  const flowEdges = useMemo(() => {
    return relationships.map(rel => {
      const style = EDGE_STYLES[rel.relationship_type] || { color: '#9ca3af', label: rel.relationship_type };
      return {
        id: `e-${rel.id}`,
        source: rel.user_id,
        target: rel.related_user_id,
        animated: style.animated,
        style: { stroke: style.color, strokeWidth: 2 },
        label: style.label,
        labelStyle: { fill: '#fff', fontWeight: 500 },
        labelBgStyle: { fill: style.color },
        labelBgPadding: [8, 4] as [number, number],
        labelBgBorderRadius: 4,
        data: { relationshipId: rel.id }
      };
    });
  }, [relationships]);

  useEffect(() => {
    setNodes(flowNodes);
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => addEdge(params, eds));
    },
    [setEdges]
  );

  const handleAddRelationship = async () => {
    if (!currentFamily || !selectedMember || !relatedMember || !relationshipType) {
      return;
    }

    try {
      await addRelationship(currentFamily.id, selectedMember, relatedMember, relationshipType);
      setShowAddModal(false);
      setSelectedMember(null);
      setRelatedMember('');
      setRelationshipType('');
    } catch (error) {
      console.error('Failed to add relationship:', error);
    }
  };

  const handleEdgeClick = (_: React.MouseEvent, edge: Edge) => {
    if (confirm('Remove this relationship?')) {
      const relId = edge.data?.relationshipId;
      if (relId) {
        deleteRelationship(relId);
      }
    }
  };

  if (!currentFamily) {
    return (
      <Card className="text-center py-12">
        <GitBranch className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          No Family Tree Yet
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Create or join a family to start building your family tree.
        </p>
      </Card>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Family Tree</h1>
        <Button onClick={() => setShowAddModal(true)}>
          <UserPlus className="w-4 h-4 mr-2" />
          Add Relationship
        </Button>
      </div>

      <Card padding="none" className="h-full overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={handleEdgeClick}
          nodeTypes={nodeTypes}
          fitView
          attributionPosition="bottom-right"
        >
          <Background color="#e5e7eb" gap={16} />
          <Controls showInteractive={false} />
          <MiniMap
            nodeColor={(node) => node.data.isUser ? '#3b82f6' : '#9ca3af'}
            maskColor="rgba(0, 0, 0, 0.1)"
          />
          <Panel position="top-left" className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setNodes(nodes)}>
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fitView()}>
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fitView()}>
              <Maximize className="w-4 h-4" />
            </Button>
          </Panel>
          <Panel position="top-right">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Relationship Colors</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(EDGE_STYLES).slice(0, 8).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: value.color }}></div>
                    <span className="text-gray-600 dark:text-gray-300">{value.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </ReactFlow>

        {members.length === 0 && !loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80">
            <div className="text-center">
              <GitBranch className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">
                Add family members to start building your tree
              </p>
            </div>
          </div>
        )}
      </Card>

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Relationship" size="lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              First Person
            </label>
            <select
              value={selectedMember || ''}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a member</option>
              {members.map(member => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Relationship
            </label>
            <select
              value={relationshipType}
              onChange={(e) => setRelationshipType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select relationship</option>
              {RELATIONHIP_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              is related to
            </label>
            <select
              value={relatedMember}
              onChange={(e) => setRelatedMember(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedMember}
            >
              <option value="">Select a member</option>
              {members
                .filter(m => m.id !== selectedMember)
                .map(member => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddRelationship}
              loading={loading}
              disabled={!selectedMember || !relatedMember || !relationshipType}
            >
              Add Relationship
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function fitView() {
  // Placeholder for fit view functionality
}
