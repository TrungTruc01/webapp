import { UserTable } from '../components/UserTable'

const users = Array.from({ length: 12 }).map((_, i) => ({
  id: String(i+1),
  name: `User ${i+1}`,
  email: `user${i+1}@example.com`,
  age: 18 + (i % 10),
  gender: (i % 2 ? 'female' : 'male') as any,
  goal: i % 3 === 0 ? 'Giảm cân' : i % 3 === 1 ? 'Tăng cơ' : 'Giữ dáng',
  status: i % 4 === 0 ? 'inactive' : 'active',
}))

export default function Users() {
  return (
    <div className="space-y-4">
      <UserTable users={users as any} />
    </div>
  )
}


