export type CurriculumTreeNode = {
  id: string;
  type: string;
  title: string;
  gradeKey: string | null;
  parentId: string | null;
  children: CurriculumTreeNode[];
};

type FlatItem = {
  id: string;
  type: string;
  title: string;
  gradeKey: string | null;
  parentId: string | null;
};

export function buildCurriculumTree(items: FlatItem[]): CurriculumTreeNode[] {
  const map = new Map<string, CurriculumTreeNode>();
  for (const item of items) {
    map.set(item.id, { ...item, children: [] });
  }

  const roots: CurriculumTreeNode[] = [];
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: CurriculumTreeNode[]) => {
    nodes.sort((a, b) => a.title.localeCompare(b.title, 'fa'));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);
  return roots;
}
