import { PlusIcon as Plus } from '@phosphor-icons/react';
import { Button } from '../../components/ui/Button';
import { openQuickAdd } from '../../state/quickAddStore';

/** クイック追加を開くボタン */
export function AddTaskButton() {
  return (
    <Button
      variant="primary"
      onClick={() => {
        openQuickAdd();
      }}
    >
      <Plus aria-hidden="true" className="size-4" />
      新しいタスク
    </Button>
  );
}
