/* Public static mock: fictional data, no credentials or live services. */
window.LOCAL_TOKEN='static-preview-not-a-secret';
window.LOCAL_USER={"id": "public-preview", "employeeNo": "DEMO-001", "name": "検証ユーザー A", "email": "preview@example.invalid", "department": "検証部署", "roles": ["admin"], "active": true, "allProjects": true, "projectIds": [], "folderCategories": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "downloadAllowed": true, "version": 1};
window.LOCAL_INITIAL_STATE={projects:[],files:[],folders:[]};
const mockRoles={"admin": {"label": "管理者", "abilities": ["staff.manage", "project.create", "project.write", "document.download"]}};
window.STATIC_MOCK_API=async(path,value)=>{
 if(value!==undefined)throw new Error('公開モックでは正式な保存・認証・資料登録は未接続です。');
 if(path==='/api/auth')return {user:window.LOCAL_USER,mfaRequired:false,setupNeeded:false,roles:mockRoles};
 if(path==='/api/state')return {projects:[],files:[],folders:[]};
 if(path==='/api/admin/staff')return {staff:[window.LOCAL_USER],projects:[]};
 if(path==='/api/admin/audit')return {records:[]};
 throw new Error('公開モックの対象外です。');
};
