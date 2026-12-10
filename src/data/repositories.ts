/**
 * データ層のインターフェース。
 * UI や状態管理はここで定義した型だけを使い、保存先（IndexedDB / 将来のクラウド）を意識しない。
 */
import type { NewTaskInput, TaskPatch } from '../domain/task';
import type {
  ColorToken,
  ID,
  Project,
  StatusCategory,
  StatusDef,
  Tag,
  Task,
  View,
} from '../domain/types';

export type Unsubscribe = () => void;
export type Listener<T> = (value: T) => void;
export type ErrorListener = (error: unknown) => void;

export interface TaskRepository {
  /** ゴミ箱に入っていないタスク（order 順） */
  list(): Promise<Task[]>;
  /** ゴミ箱のタスク（削除が新しい順） */
  listDeleted(): Promise<Task[]>;
  get(id: ID): Promise<Task | undefined>;
  create(input: NewTaskInput): Promise<Task>;
  update(id: ID, patch: TaskPatch): Promise<Task>;
  /** ゴミ箱に入れる。サブタスクも一緒に入れ、入れたタスクの ID を返す（元に戻すときに使う） */
  softDelete(id: ID): Promise<ID[]>;
  /** ゴミ箱から戻す。親がゴミ箱にあれば親もたどって戻し、戻した ID を返す */
  restore(ids: readonly ID[]): Promise<ID[]>;
  /** 指定日時より前にゴミ箱に入れたタスクを完全に削除し、件数を返す */
  purgeDeleted(deletedBefore: Date): Promise<number>;
  /**
   * ゴミ箱のタスクを完全に削除し、件数を返す。ゴミ箱にあるサブタスクも一緒に消す。
   * ゴミ箱に入っていないタスクは消さない
   */
  purge(ids: readonly ID[]): Promise<number>;
  /** ゴミ箱に入っていないタスクの変化を購読する */
  subscribe(listener: Listener<Task[]>, onError?: ErrorListener): Unsubscribe;
  /** ゴミ箱のタスク（削除が新しい順）の変化を購読する */
  subscribeDeleted(listener: Listener<Task[]>, onError?: ErrorListener): Unsubscribe;
}

export interface StatusInput {
  name: string;
  color: ColorToken;
  category: StatusCategory;
}
export type StatusPatch = Partial<StatusInput & { order: number }>;

export interface StatusRepository {
  list(): Promise<StatusDef[]>;
  create(input: StatusInput): Promise<StatusDef>;
  update(id: ID, patch: StatusPatch): Promise<StatusDef>;
  /**
   * 削除する。そのステータスのタスクは replacementId のステータスに移す。
   * 最後の 1 つと、種類が「完了」の最後の 1 つは削除できない
   */
  remove(id: ID, replacementId: ID): Promise<void>;
  subscribe(listener: Listener<StatusDef[]>, onError?: ErrorListener): Unsubscribe;
}

export interface TagInput {
  name: string;
  color: ColorToken;
}
export type TagPatch = Partial<TagInput>;

export interface TagRepository {
  /** 名前順 */
  list(): Promise<Tag[]>;
  create(input: TagInput): Promise<Tag>;
  update(id: ID, patch: TagPatch): Promise<Tag>;
  /** 削除する。タスクに付いていたこのタグも外す */
  remove(id: ID): Promise<void>;
  subscribe(listener: Listener<Tag[]>, onError?: ErrorListener): Unsubscribe;
}

export interface ProjectInput {
  name: string;
  color: ColorToken;
  icon: string;
}
export type ProjectPatch = Partial<ProjectInput & { archived: boolean; order: number }>;

export interface ProjectRepository {
  list(): Promise<Project[]>;
  create(input: ProjectInput): Promise<Project>;
  update(id: ID, patch: ProjectPatch): Promise<Project>;
  /** 削除する。タスクとビューからこのプロジェクトの指定を外す（タスク自体は消さない） */
  remove(id: ID): Promise<void>;
  subscribe(listener: Listener<Project[]>, onError?: ErrorListener): Unsubscribe;
}

export type ViewInput = Pick<
  View,
  'name' | 'type' | 'filters' | 'sorts' | 'groupBy' | 'visibleColumns' | 'projectId'
>;
export type ViewPatch = Partial<ViewInput & { order: number }>;

export interface ViewRepository {
  list(): Promise<View[]>;
  get(id: ID): Promise<View | undefined>;
  create(input: ViewInput): Promise<View>;
  update(id: ID, patch: ViewPatch): Promise<View>;
  remove(id: ID): Promise<void>;
  subscribe(listener: Listener<View[]>, onError?: ErrorListener): Unsubscribe;
}

/** バックアップに含める全データ（ゴミ箱のタスクも含む） */
export interface BackupData {
  tasks: Task[];
  statuses: StatusDef[];
  tags: Tag[];
  projects: Project[];
  views: View[];
}

export interface BackupRepository {
  /** 全データを取り出す */
  exportAll(): Promise<BackupData>;
  /** 全データを data で置き換える。途中で失敗したら何も変えない */
  replaceAll(data: BackupData): Promise<void>;
}

export interface Repositories {
  backup: BackupRepository;
  tasks: TaskRepository;
  statuses: StatusRepository;
  tags: TagRepository;
  projects: ProjectRepository;
  views: ViewRepository;
}
